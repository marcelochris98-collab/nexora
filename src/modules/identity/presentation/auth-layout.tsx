import Image from "next/image";
import type { ReactNode } from "react";
import { brandConfig, pageBackgrounds } from "@/config/brand";
import { AuthBackground } from "./auth-background";
import { AuthLogo } from "./auth-logo";

export function AuthLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main
      id="main-content"
      className="relative isolate flex min-h-svh w-full items-center justify-center bg-white px-4 py-6 sm:px-8 sm:py-10 lg:px-[7vw] lg:py-12"
    >
      <AuthBackground />
      <div className="relative grid w-full max-w-3xl overflow-hidden rounded-3xl border border-border/60 bg-white shadow-[0_16px_40px_-16px_#10282038] min-[56rem]:min-h-[clamp(35rem,67svh,40rem)] min-[56rem]:max-w-7xl min-[56rem]:grid-cols-2">
        <div className="relative isolate flex min-h-76 min-w-0 flex-col items-start justify-center overflow-hidden bg-foreground p-6 text-white sm:min-h-86 sm:p-8 lg:px-12 lg:py-14 xl:px-14">
          <Image
            src={pageBackgrounds.authentication}
            alt=""
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 896px) 1080px, (min-width: 832px) 768px, (min-width: 480px) 100vw, 480px"
            className="-z-20 object-cover object-[28%_center] min-[56rem]:origin-bottom-left min-[56rem]:scale-115 min-[56rem]:object-[24%_center]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#053b30ef,#0b3a30a8_56%,#10282055),linear-gradient(0deg,#063d32ed,transparent_72%)]"
          />
          <div className="max-w-[27rem]">
            <AuthLogo />
            <p className="mt-5 font-heading text-[clamp(2rem,3.1vw,2.75rem)] font-bold leading-[1.15] tracking-tight text-balance lg:mt-8">
              {brandConfig.tagline}
            </p>
            <div
              aria-hidden="true"
              className="my-4 h-1 w-12 rounded-full bg-secondary lg:my-6 lg:h-1.5 lg:w-[4.5rem]"
            />
            <p className="max-w-[25rem] text-sm leading-6 text-white sm:text-base lg:text-lg lg:leading-7">
              L’emploi, les services professionnels et les possibilités
              d’évolution réunis dans une même vision.
            </p>
          </div>
        </div>
        <div className="min-w-0 self-center px-5 py-8 text-foreground sm:px-8 lg:p-10 xl:px-12">
          <header className="mb-6 space-y-2">
            <h1 className="font-heading text-[clamp(2rem,2.6vw,2.25rem)] font-bold leading-tight tracking-tight text-balance">
              {title}
            </h1>
            <p className="text-base leading-6 text-pretty text-muted-foreground">
              {description}
            </p>
          </header>
          {children}
        </div>
      </div>
    </main>
  );
}
