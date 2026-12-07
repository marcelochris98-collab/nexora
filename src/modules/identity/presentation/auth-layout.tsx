import Image from "next/image";
import type { ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { brandConfig, pageBackgrounds } from "@/config/brand";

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
      className="relative isolate flex min-h-svh w-full items-center overflow-hidden bg-[#102820] px-4 py-8 sm:px-8 lg:min-h-svh lg:px-12"
    >
      <Image
        src={pageBackgrounds.authentication}
        alt=""
        fill
        preload
        sizes="100vw"
        className="object-cover object-[62%_center] sm:object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-linear-to-r from-[#102820]/95 via-[#176E55]/75 to-[#102820]/60"
      />
      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <section className="mx-auto w-full max-w-xl text-center text-white lg:mx-0 lg:text-left">
          <Image
            src={brandConfig.assets.logoHorizontal}
            alt={brandConfig.name}
            width={261}
            height={72}
            className="mx-auto h-auto w-52 sm:w-60 lg:mx-0"
          />
          <p className="mt-6 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            {brandConfig.tagline}
          </p>
          <p className="mx-auto mt-4 max-w-lg text-base leading-7 text-white/90 sm:text-lg sm:leading-8 lg:mx-0">
            L’emploi, les services professionnels et les possibilités
            d’évolution réunis dans une même vision.
          </p>
        </section>

        <Card className="mx-auto w-full max-w-xl border-white/50 bg-white/95 shadow-2xl backdrop-blur-md [--card-spacing:--spacing(6)] sm:[--card-spacing:--spacing(8)]">
          <CardHeader className="gap-2">
            <h1 className="font-heading text-3xl font-bold tracking-tight">
              {title}
            </h1>
            <CardDescription className="text-base leading-6">
              {description}
            </CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </main>
  );
}
