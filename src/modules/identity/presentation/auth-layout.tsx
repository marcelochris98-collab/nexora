import type { CSSProperties, ReactNode } from "react";
import { brandConfig, pageBackgrounds } from "@/config/brand";
import { AuthLogo } from "./auth-logo";
import { AuthNavigation } from "./auth-navigation";

export function AuthLayout({
  title,
  description,
  children,
  backTo = "/connexion",
}: {
  title: string;
  description: string;
  children: ReactNode;
  backTo?: "/" | "/connexion";
}) {
  return (
    <main
      id="main-content"
      className="grid min-h-dvh w-full bg-white lg:grid-cols-2"
    >
      <div
        style={
          {
            "--auth-photo": `url(${pageBackgrounds.authentication})`,
          } as CSSProperties
        }
        className="hidden min-w-0 flex-col items-start justify-center bg-foreground bg-cover bg-[position:32%_center] px-[clamp(3.5rem,4.2vw,5rem)] py-16 text-white lg:flex lg:bg-[image:linear-gradient(100deg,#102820f2,#125442bd_64%,#176e555c),linear-gradient(0deg,#102820c2,transparent_75%),var(--auth-photo)]"
      >
        <div className="max-w-[34rem]">
          <AuthLogo className="w-52 xl:w-60" />
          <p className="mt-9 font-heading text-[clamp(2.75rem,3.2vw,3.5rem)] font-bold leading-[1.12] tracking-tight text-balance">
            {brandConfig.tagline}
          </p>
          <div
            aria-hidden="true"
            className="my-6 h-1.5 w-[4.5rem] rounded-full bg-secondary"
          />
          <p className="max-w-[29rem] text-lg leading-relaxed text-white xl:text-xl">
            L’emploi, les services professionnels et les possibilités
            d’évolution réunis dans une même vision.
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col bg-white px-5 pt-3 pb-8 text-foreground sm:px-6 lg:px-[clamp(2rem,3.4vw,4rem)] lg:pt-6 lg:pb-8">
        <div className="mx-auto flex w-full flex-1 flex-col lg:max-w-[600px]">
          <AuthNavigation href={backTo} />
          <div className="pt-5 lg:my-auto lg:py-9">
            <AuthLogo onLight className="mx-auto mb-7 w-36 lg:hidden" />
            <header className="mb-6 space-y-2">
              <h1 className="font-heading text-[1.75rem] font-bold leading-tight tracking-tight text-balance lg:text-[clamp(2rem,2.6vw,2.5rem)]">
                {title}
              </h1>
              <p className="text-base leading-6 text-pretty text-muted-foreground lg:text-[1.0625rem]">
                {description}
              </p>
            </header>
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
