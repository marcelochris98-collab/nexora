"use client";

import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" className="py-10">
      <Container className="grid gap-4">
        <h1 className="font-heading text-2xl font-semibold">
          Profil professionnel indisponible
        </h1>
        <p role="alert">Le profil n’a pas pu être chargé.</p>
        <Button className="w-fit" onClick={reset}>
          Réessayer
        </Button>
      </Container>
    </main>
  );
}
