-- Read projections never include payment identifiers or external references for participants.
alter table public.payment_records add column operation_id uuid unique;
create index payment_records_commission_paid_idx on public.payment_records (commission_id, paid_at desc);
alter policy payment_records_admin_only on public.payment_records
  using ((select private.is_admin()) and (select private.is_active_service_account()));
grant select (commission_id, amount, payment_method, external_reference, paid_at, created_at, status)
  on public.payment_records to authenticated;

create view public.admin_commissions with (security_barrier = true) as
select a.id as assignment_id, r.title, a.status as mission_status, a.assigned_at,
  g.agreed_at, g.terms_version, a.agreed_amount as base_amount, g.commission_rate,
  round(a.agreed_amount * g.commission_rate / 100) as commission_amount,
  case when g.payer_id = r.client_id then 'Client' else 'Prestataire' end as payer,
  concat_ws(' ', person.first_name, person.last_name) as payer_name,
  c.id as commission_id, case when c.status='PENDING' and c.due_at <= now() then 'DUE' else c.status end as status, c.due_at,
  coalesce((select sum(p.amount) from public.payment_records p
    where p.commission_id = c.id and p.status = 'PAID'), 0) as received
from public.service_assignments a
join public.service_requests r on r.id = a.request_id
join public.service_proposals proposal on proposal.id = a.proposal_id and proposal.request_id = r.id
join public.professional_profiles provider on provider.id = proposal.provider_id
join public.commercial_agreements g on g.proposal_id = proposal.id
join public.profiles person on person.id = g.payer_id
left join public.commissions c on c.assignment_id = a.id
where (select private.is_admin()) and (select private.is_active_service_account())
  and g.agreed_at <= a.assigned_at and isfinite(g.agreed_at) and a.currency = 'XAF'
  and g.payer_id in (r.client_id, provider.user_id) and g.agreed_by in (r.client_id, provider.user_id)
  and (a.status <> 'CANCELLED' or c.id is not null);

create function public.open_commission(p_assignment uuid, p_due timestamptz)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  entry public.commissions;
begin
  perform private.require_service_selection_admin();
  if p_due is null or not isfinite(p_due) then
    raise exception 'Échéance requise' using errcode='22023';
  end if;
  perform 1 from public.service_assignments where id=p_assignment for update;
  insert into public.commissions (assignment_id,base_amount,commission_rate,commission_amount,payer_id,status,agreed_at,due_at)
  select v.assignment_id,v.base_amount,v.commission_rate,v.commission_amount,g.payer_id,
    case when p_due > now() then 'PENDING' else 'DUE' end,v.agreed_at,p_due
  from public.admin_commissions v
  join public.service_assignments a on a.id=v.assignment_id
  join public.commercial_agreements g on g.proposal_id=a.proposal_id
  where v.assignment_id=p_assignment and v.commission_amount > 0 and p_due >= v.agreed_at
  returning * into entry;
  if not found then raise exception 'Attribution ou échéance invalide' using errcode='23514'; end if;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,new_state,correlation_id)
  values(auth.uid(),'CREATE','COMMISSION',entry.id,
    jsonb_build_object('amount',entry.commission_amount,'due',entry.due_at,'status',entry.status),p_assignment);
  return entry.id;
end;
$$;

create function public.record_commission_payment(p_commission uuid,p_operation uuid,p_amount numeric,
  p_method text,p_paid timestamptz,p_reference text default null)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  entry public.commissions;
  prior public.payment_records;
  total numeric;
  receipt uuid;
  next_status text;
  method text := btrim(p_method);
  ref text := nullif(btrim(p_reference),'');
begin
  perform private.require_service_selection_admin();
  select * into entry from public.commissions where id=p_commission for update;
  if not found then raise exception 'Commission indisponible' using errcode='P0002'; end if;
  if p_operation is null or p_amount is null or p_amount not between 1 and 99999999999999
     or trunc(p_amount) <> p_amount or coalesce(length(method),0) not between 1 and 30
     or length(ref)>100 or p_paid is null or not isfinite(p_paid) or p_paid > clock_timestamp() then
    raise exception 'Règlement invalide' using errcode='22023';
  end if;
  select * into prior from public.payment_records where operation_id=p_operation;
  if found then
    if (prior.commission_id,prior.amount,prior.payment_method,prior.external_reference,prior.paid_at,prior.recorded_by)
       is distinct from (p_commission,p_amount,method,ref,p_paid,auth.uid()) then
      raise exception 'Opération déjà utilisée' using errcode='23505';
    end if;
    return prior.id;
  end if;
  select coalesce(sum(amount),0)+p_amount into total from public.payment_records
    where commission_id=p_commission and status='PAID';
  if entry.status in ('CANCELLED','PAID') or total > entry.commission_amount then
    raise exception 'Solde insuffisant' using errcode='23514';
  end if;
  insert into public.payment_records(commission_id,operation_id,amount,payment_method,external_reference,status,recorded_by,paid_at)
  values(p_commission,p_operation,p_amount,method,ref,'PAID',auth.uid(),p_paid) returning id into receipt;
  next_status := case when total=entry.commission_amount then 'PAID' else 'PARTIALLY_PAID' end;
  update public.commissions set status=next_status where id=p_commission;
  insert into public.audit_logs(actor_id,action,entity_type,entity_id,previous_state,new_state,correlation_id)
  values(auth.uid(),'CREATE','PAYMENT_RECORD',receipt,jsonb_build_object('status',entry.status),
    jsonb_build_object('amount',p_amount,'received',total,'status',next_status),p_commission);
  return receipt;
end;
$$;

create function public.read_mission_commission(p_assignment uuid)
returns table (amount numeric, rate numeric, received numeric, state text, due_at timestamptz, payer text)
language sql stable security definer set search_path = ''
as $$
  select c.commission_amount,c.commission_rate,
    coalesce((select sum(p.amount) from public.payment_records p where p.commission_id=c.id and p.status='PAID'),0),
    case when c.status='PENDING' and c.due_at <= now() then 'DUE' else c.status::text end,c.due_at,
    case when c.payer_id=r.client_id then 'Client' else 'Prestataire' end
  from public.commissions c join public.service_assignments a on a.id=c.assignment_id
  join public.service_requests r on r.id=a.request_id
  join public.service_proposals p on p.id=a.proposal_id and p.request_id=r.id
  join public.professional_profiles profile on profile.id=p.provider_id
  where c.assignment_id=p_assignment and private.is_active_service_account()
    and (auth.uid() in (r.client_id,profile.user_id) or private.is_admin());
$$;

revoke all on public.admin_commissions from public,anon,authenticated;
grant select on public.admin_commissions to authenticated;
revoke execute on function public.open_commission(uuid,timestamptz),
 public.record_commission_payment(uuid,uuid,numeric,text,timestamptz,text),
 public.read_mission_commission(uuid) from public,anon,authenticated;
grant execute on function public.open_commission(uuid,timestamptz),
 public.record_commission_payment(uuid,uuid,numeric,text,timestamptz,text),
 public.read_mission_commission(uuid) to authenticated;
