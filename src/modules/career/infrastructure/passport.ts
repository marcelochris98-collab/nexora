import "server-only";

import {
  readCareerEntries,
  readCareerInformation,
  readCareerSkills,
  type CareerSession,
} from "./profile";

type Supabase = CareerSession["supabase"];

export type OwnMission = {
  assignmentId: string;
  requestId: string;
  title: string;
  categoryName: string | null;
  startedAt: string | null;
  completedAt: string | null;
  reference: {
    id: string;
    content: string;
    status: string;
    visibility: string;
    confirmedAt: string | null;
  } | null;
};

export type ReferenceableMission = {
  assignmentId: string;
  title: string;
  categoryName: string | null;
  completedAt: string | null;
};

function dataOrThrow<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  if (result.data === null)
    throw new Error("Données du passeport indisponibles.");
  return result.data;
}

async function readOwnSlug(supabase: Supabase, profileId: string) {
  const result = await supabase
    .from("professional_profiles")
    .select("slug")
    .eq("id", profileId)
    .maybeSingle();
  return dataOrThrow(result).slug;
}

export async function readOwnMissions(
  supabase: Supabase,
): Promise<OwnMission[]> {
  const rows = dataOrThrow(await supabase.rpc("read_own_mission_history"));
  return rows.map((row) => ({
    assignmentId: row.assignment_id,
    requestId: row.request_id,
    title: row.title,
    categoryName: row.category_name ?? null,
    startedAt: row.started_at ?? null,
    completedAt: row.completed_at ?? null,
    reference: row.reference_id
      ? {
          id: row.reference_id,
          content: row.reference_content ?? "",
          status: row.reference_status ?? "PENDING",
          visibility: row.reference_visibility ?? "PRIVATE",
          confirmedAt: row.reference_confirmed_at ?? null,
        }
      : null,
  }));
}

export async function readReferenceableMissions(
  supabase: Supabase,
): Promise<ReferenceableMission[]> {
  const rows = dataOrThrow(
    await supabase.rpc("read_own_referenceable_missions"),
  );
  return rows.map((row) => ({
    assignmentId: row.assignment_id,
    title: row.title,
    categoryName: row.category_name ?? null,
    completedAt: row.completed_at ?? null,
  }));
}

export async function readOwnPassport(session: CareerSession) {
  const information = await readCareerInformation(session);
  const { profile } = information;
  const [slug, person, referenceable] = await Promise.all([
    profile ? readOwnSlug(session.supabase, profile.id) : null,
    session.supabase
      .from("profiles")
      .select("first_name,last_name")
      .eq("id", session.user.id)
      .single(),
    readReferenceableMissions(session.supabase),
  ]);
  const fullName = person.error
    ? null
    : [person.data?.first_name, person.data?.last_name]
        .filter(Boolean)
        .join(" ")
        .trim() || null;
  if (!profile) {
    return {
      ...information,
      slug,
      fullName,
      skills: null,
      entries: null,
      missions: [],
      referenceable,
    };
  }
  const [skills, entries, missions] = await Promise.all([
    readCareerSkills(session.supabase, profile.id, ""),
    readCareerEntries(session, profile.id),
    readOwnMissions(session.supabase),
  ]);
  return {
    ...information,
    slug,
    fullName,
    skills,
    entries,
    missions,
    referenceable,
  };
}

export function locationName(
  locations: { id: string; name: string }[],
  locationId: string | null,
) {
  return locations.find(({ id }) => id === locationId)?.name ?? null;
}
