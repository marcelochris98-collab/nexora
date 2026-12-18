import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { LoadingState } from "@/components/shared/loading-state";
import { careerProfilePath } from "@/modules/career/domain/profile";
import {
  updateAvatar,
  updatePersonalProfile,
  updateProfessionalProfile,
} from "@/modules/identity/application/profile-actions";
import { requireSession } from "@/modules/identity/application/session";
import { AuthField } from "@/modules/identity/presentation/auth-field";
import { AuthPage } from "@/modules/identity/presentation/auth-page";
import { SettingsForm } from "@/modules/identity/presentation/settings-form";

export const metadata: Metadata = {
  title: "Mon profil — Nexora",
  robots: { index: false },
};

const controlClass =
  "min-h-11 w-full rounded-lg border border-input bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-ring";

async function ProfileForms() {
  const { supabase, user } = await requireSession({ readOnly: true });
  const [personal, professional, locations, skills] = await Promise.all([
    supabase
      .from("profiles")
      .select("first_name,last_name,phone,location_id,avatar_path")
      .eq("id", user.id)
      .maybeSingle(),
    supabase.rpc("read_own_professional_profile").maybeSingle(),
    supabase.from("locations").select("id,name").order("name"),
    supabase.from("skills").select("id,name").order("name"),
  ]);

  if (
    personal.error ||
    !personal.data ||
    professional.error ||
    locations.error ||
    skills.error
  ) {
    return <p role="alert">Le profil n’a pas pu être chargé.</p>;
  }

  const person = personal.data;
  const profile = professional.data;
  const [linked, avatar] = await Promise.all([
    profile
      ? supabase
          .from("profile_skills")
          .select("skill_id")
          .eq("profile_id", profile.id)
      : null,
    person.avatar_path?.startsWith(`${user.id}/`)
      ? supabase.storage
          .from("profile-avatars")
          .createSignedUrl(person.avatar_path, 300)
      : null,
  ]);
  if (linked?.error)
    return (
      <p role="alert">Les compétences du profil n’ont pas pu être chargées.</p>
    );
  const linkedSkills = new Set(linked?.data?.map(({ skill_id }) => skill_id));

  return (
    <div className="grid gap-6">
      <Link
        href="/espace"
        className="text-sm font-medium text-primary underline underline-offset-4"
      >
        Retour à mon espace
      </Link>
      <Link
        href={careerProfilePath}
        className="text-sm font-medium text-primary underline underline-offset-4"
      >
        Gérer mon parcours professionnel
      </Link>
      <SettingsForm
        title="Informations personnelles"
        submitLabel="Enregistrer mes informations"
        action={updatePersonalProfile}
      >
        <AuthField
          id="profile-first-name"
          name="firstName"
          label="Prénom"
          defaultValue={person.first_name}
          maxLength={100}
          autoComplete="given-name"
          required
        />
        <AuthField
          id="profile-last-name"
          name="lastName"
          label="Nom"
          defaultValue={person.last_name}
          maxLength={100}
          autoComplete="family-name"
          required
        />
        <AuthField
          id="profile-phone"
          name="phone"
          type="tel"
          label="Téléphone"
          defaultValue={person.phone ?? ""}
          maxLength={20}
          autoComplete="tel"
        />
        <label className="grid gap-2 font-medium">
          Localité
          <select
            className={controlClass}
            name="locationId"
            defaultValue={person.location_id ?? ""}
          >
            <option value="">Non renseignée</option>
            {locations.data.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </SettingsForm>

      <SettingsForm
        title="Photo de profil privée"
        submitLabel="Enregistrer ma photo"
        action={updateAvatar}
      >
        {avatar?.data && (
          <Image
            src={avatar.data.signedUrl}
            alt="Ta photo de profil"
            width={80}
            height={80}
            unoptimized
            className="size-20 rounded-full object-cover"
          />
        )}
        <AuthField
          id="profile-avatar"
          name="avatar"
          type="file"
          label="Choisir une image JPEG, PNG ou WebP (750 Kio max.)"
          accept="image/jpeg,image/png,image/webp"
          required
        />
      </SettingsForm>

      <SettingsForm
        id="profil-professionnel"
        title="Profil professionnel"
        submitLabel="Enregistrer mon profil"
        action={updateProfessionalProfile}
      >
        <AuthField
          id="professional-headline"
          name="headline"
          label="Titre professionnel"
          defaultValue={profile?.headline ?? ""}
          maxLength={150}
          required
        />
        <label className="grid gap-2 font-medium">
          Biographie
          <textarea
            className={controlClass}
            name="bio"
            rows={4}
            maxLength={4000}
            defaultValue={profile?.bio ?? ""}
          />
        </label>
        <AuthField
          id="professional-availability"
          name="availability"
          label="Disponibilité professionnelle"
          defaultValue={profile?.availability ?? ""}
          maxLength={30}
          required
        />
        <AuthField
          id="professional-portfolio"
          name="portfolioUrl"
          type="url"
          label="Lien vers ton portfolio"
          defaultValue={profile?.portfolio_url ?? ""}
          maxLength={2048}
        />
        <label className="grid gap-2 font-medium">
          Visibilité du profil professionnel
          <select
            className={controlClass}
            name="visibility"
            defaultValue={
              profile?.visibility === "PUBLIC" ? "PUBLIC" : "PRIVATE"
            }
            aria-describedby="visibility-help"
          >
            <option value="PRIVATE">Privé</option>
            <option value="PUBLIC">Public</option>
          </select>
        </label>
        <p id="visibility-help" className="text-muted-foreground">
          Tes coordonnées et ta photo restent privées.
        </p>
        <fieldset className="rounded-lg border border-border px-4 pb-2">
          <legend className="px-1 font-medium">Compétences</legend>
          {skills.data.map(({ id, name }) => (
            <label
              key={id}
              className="flex min-h-10 cursor-pointer items-center gap-2"
            >
              <input
                name="skillIds"
                type="checkbox"
                value={id}
                defaultChecked={linkedSkills.has(id)}
                className="size-4 accent-primary"
              />
              {name}
            </label>
          ))}
        </fieldset>
      </SettingsForm>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <AuthPage
      title="Mon profil"
      description="Gère tes informations et choisis la visibilité de ton profil professionnel."
      maxWidth="4xl"
    >
      <Suspense fallback={<LoadingState label="Chargement de ton profil…" />}>
        <ProfileForms />
      </Suspense>
    </AuthPage>
  );
}
