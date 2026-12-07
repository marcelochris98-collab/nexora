"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { signOut } from "../application/session-actions";

export function SignOutButton() {
  const [error, action, pending] = useActionState(signOut, null);
  return (
    <form action={action} className="grid gap-2">
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        className="min-h-11 justify-self-start"
      >
        {pending ? "Déconnexion en cours…" : "Me déconnecter"}
      </Button>
    </form>
  );
}
