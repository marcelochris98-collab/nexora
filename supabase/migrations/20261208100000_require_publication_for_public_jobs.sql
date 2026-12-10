create or replace function private.is_job_public(offer public.job_offers)
returns boolean
language sql
stable
set search_path = ''
as $$
  select offer.status = 'PUBLISHED'
    and offer.published_at is not null
    and offer.published_at <= statement_timestamp()
    and (offer.expires_at is null or offer.expires_at > statement_timestamp());
$$;

alter policy job_offers_public_or_admin_read on public.job_offers
using (
  (
    status = 'PUBLISHED'
    and published_at is not null
    and published_at <= statement_timestamp()
    and (expires_at is null or expires_at > statement_timestamp())
  )
  or created_by = (select auth.uid())
  or (select private.is_admin())
);
