import Link from "next/link";
import { Container } from "@/components/layout/container";

export default function JobNotFound() {
  return (
    <Container className="grid gap-3 py-10">
      <h1 className="font-heading text-3xl font-bold text-foreground">
        Offre indisponible
      </h1>
      <p className="text-sm text-muted-foreground">
        Cette offre n’est plus accessible.
      </p>
      <Link
        href="/jobs"
        className="min-h-11 w-fit text-sm font-semibold text-primary underline"
      >
        Retour aux offres
      </Link>
    </Container>
  );
}
