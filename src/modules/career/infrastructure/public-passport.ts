import "server-only";

import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export type PublicPassportIdentity = {
  profileId: string;
  fullName: string;
  headline: string;
  bio: string | null;
  portfolioUrl: string | null;
  locationName: string | null;
};

export type PublicMission = {
  assignmentId: string;
  title: string;
  categoryName: string | null;
  startedAt: string | null;
  completedAt: string | null;
  description: string | null;
  reference: {
    content: string;
    author: string;
    confirmedAt: string | null;
  } | null;
};

type Client = ReturnType<typeof createClient<Database>>;

function publicClient(): Client {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createClient<Database>(url, publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}

function dataOrThrow<T>(result: { data: T | null; error: unknown }): T {
  if (result.error) throw result.error;
  if (result.data === null) throw new Error("Passeport public indisponible.");
  return result.data;
}

export async function readPublicPassportIdentity(
  slug: string,
): Promise<PublicPassportIdentity | null> {
  await connection();
  const row = (
    await publicClient().rpc("read_public_passport_identity", { p_slug: slug })
  ).data?.[0];
  if (!row) return null;
  return {
    profileId: row.profile_id,
    fullName: row.full_name,
    headline: row.headline,
    bio: row.bio ?? null,
    portfolioUrl: row.portfolio_url ?? null,
    locationName: row.location_name ?? null,
  };
}

type RawPublicMission = {
  assignment_id: string;
  title: string;
  category_name: string | null;
  started_at: string | null;
  completed_at: string | null;
  description: string | null;
  reference_content: string | null;
  reference_author: string | null;
  reference_confirmed_at: string | null;
};

export async function readPublicPassportContent(profileId: string) {
  await connection();
  const supabase = publicClient();
  const [skills, educations, experiences, portfolio, missions] =
    await Promise.all([
      supabase
        .from("profile_skills")
        .select("skill:skills(id,name)")
        .eq("profile_id", profileId),
      supabase
        .from("educations")
        .select(
          "degree,institution,field_of_study,started_on,completed_on,description",
        )
        .eq("profile_id", profileId)
        .order("started_on", { ascending: false, nullsFirst: false })
        .order("id"),
      supabase
        .from("professional_experiences")
        .select("organization_name,position,description,started_on,ended_on")
        .eq("profile_id", profileId)
        .order("started_on", { ascending: false })
        .order("id"),
      supabase
        .from("portfolio_projects")
        .select("title,description,project_url,completed_on")
        .eq("profile_id", profileId)
        .order("completed_on", { ascending: false, nullsFirst: false })
        .order("id"),
      supabase.rpc("read_public_mission_history", { p_profile_id: profileId }),
    ]);
  return {
    skills: dataOrThrow(skills)
      .flatMap(({ skill }) =>
        skill ? [{ id: skill.id, name: skill.name }] : [],
      )
      .sort((left, right) => left.name.localeCompare(right.name, "fr")),
    educations: dataOrThrow(educations),
    experiences: dataOrThrow(experiences),
    portfolio: dataOrThrow(portfolio),
    missions: (
      dataOrThrow(missions) as unknown as RawPublicMission[]
    ).map<PublicMission>((row) => ({
      assignmentId: row.assignment_id,
      title: row.title,
      categoryName: row.category_name ?? null,
      startedAt: row.started_at ?? null,
      completedAt: row.completed_at ?? null,
      description: row.description ?? null,
      reference: row.reference_content
        ? {
            content: row.reference_content,
            author: row.reference_author ?? "",
            confirmedAt: row.reference_confirmed_at ?? null,
          }
        : null,
    })),
  };
}
