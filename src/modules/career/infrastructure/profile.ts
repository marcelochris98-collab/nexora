import "server-only";

import type { requireSession } from "@/modules/identity/application/session";

export type CareerSession = Awaited<ReturnType<typeof requireSession>>;
type Database = CareerSession["supabase"];

function dataOrThrow<T>(result: { data: T; error: unknown }) {
  if (result.error) throw result.error;
  return result.data;
}

function requiredData<T>(result: { data: T | null; error: unknown }): T {
  const data = dataOrThrow(result);
  if (data === null) throw new Error("Données du profil indisponibles.");
  return data;
}

export async function readCareerInformation({ supabase, user }: CareerSession) {
  const [person, profile, domain, locations] = await Promise.all([
    supabase
      .from("profiles")
      .select("avatar_path,location_id")
      .eq("id", user.id)
      .single(),
    supabase.rpc("read_own_professional_profile").maybeSingle(),
    supabase.rpc("read_own_career_domain"),
    supabase.from("locations").select("id,name").order("name"),
  ]);
  const { avatar_path: avatarPath, location_id: locationId } =
    requiredData(person);
  const avatar = await signCareerFile(
    supabase,
    user.id,
    "profile-avatars",
    avatarPath,
  );
  return {
    profile: dataOrThrow(profile),
    domain: dataOrThrow(domain),
    locations: requiredData(locations),
    locationId,
    avatar,
  };
}

export async function signCareerFile(
  supabase: Database,
  ownerId: string,
  bucket: "profile-avatars" | "career-portfolio" | "professional-documents",
  path: string | null,
  download: string | boolean = false,
) {
  if (!path?.startsWith(`${ownerId}/`)) return null;
  const { data } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 120, { download });
  return data?.signedUrl ?? null;
}

export async function readCareerEntries(
  { supabase, user }: CareerSession,
  profileId: string,
) {
  const [educations, experiences, projects, imagePaths, goals, documents] =
    await Promise.all([
      supabase
        .from("educations")
        .select("*")
        .eq("profile_id", profileId)
        .order("started_on", { ascending: false, nullsFirst: false })
        .order("id"),
      supabase
        .from("professional_experiences")
        .select("*")
        .eq("profile_id", profileId)
        .order("started_on", { ascending: false })
        .order("id"),
      supabase
        .from("portfolio_projects")
        .select("id,title,description,project_url,completed_on")
        .eq("profile_id", profileId)
        .order("completed_on", { ascending: false, nullsFirst: false })
        .order("id"),
      supabase.rpc("read_own_career_portfolio_images"),
      supabase
        .from("career_goals")
        .select("*")
        .eq("profile_id", profileId)
        .order("target_date", { nullsFirst: false })
        .order("id"),
      supabase
        .from("professional_documents")
        .select("id,document_type,original_name,storage_path,created_at")
        .eq("profile_id", profileId)
        .order("created_at", { ascending: false })
        .order("id"),
    ]);
  const paths = new Map(
    requiredData(imagePaths).map(({ id, image_path }) => [id, image_path]),
  );
  const portfolio = await Promise.all(
    requiredData(projects).map(async (project) => {
      const path = paths.get(project.id) ?? null;
      return {
        ...project,
        hasImage: Boolean(path),
        image: await signCareerFile(
          supabase,
          user.id,
          "career-portfolio",
          path,
        ),
      };
    }),
  );
  const files = await Promise.all(
    requiredData(documents).map(async ({ storage_path, ...file }) => ({
      ...file,
      url: await signCareerFile(
        supabase,
        user.id,
        "professional-documents",
        storage_path,
        file.original_name,
      ),
    })),
  );
  return {
    educations: requiredData(educations),
    experiences: requiredData(experiences),
    goals: requiredData(goals),
    portfolio,
    files,
  };
}

export async function readCareerSkills(
  supabase: Database,
  profileId: string,
  search: string,
) {
  const linked = requiredData(
    await supabase
      .from("profile_skills")
      .select("skill:skills(id,name)")
      .eq("profile_id", profileId),
  );
  const skills = linked
    .flatMap(({ skill }) => (skill ? [skill] : []))
    .sort((left, right) => left.name.localeCompare(right.name, "fr"));
  if (!search) return { skills, matches: [] };

  const results = await supabase
    .from("skills")
    .select("id,name")
    .order("name")
    .order("id")
    .ilike("name", `%${search.replace(/[\\%_]/g, "\\$&")}%`)
    .limit(25);
  const selected = new Set(skills.map(({ id }) => id));
  return {
    skills,
    matches: requiredData(results).filter(({ id }) => !selected.has(id)),
  };
}
