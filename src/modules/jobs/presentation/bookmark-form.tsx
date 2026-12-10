"use client";

import { Bookmark } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { loginHref } from "@/modules/identity/schemas/login-return";
import { setJobBookmark } from "../application/bookmark-actions";

export type BookmarkProps = {
  connected: boolean;
  saved: boolean;
  returnTo: string;
};

export function BookmarkForm({
  jobId,
  connected,
  saved,
  returnTo,
  compact = false,
}: BookmarkProps & { jobId: string; compact?: boolean }) {
  const [error, action, pending] = useActionState(
    setJobBookmark.bind(null, jobId, !saved, returnTo),
    "",
  );
  const label = saved ? "Retirer des favoris" : "Ajouter aux favoris";
  const className = compact
    ? "size-11 min-h-11 p-0 text-primary"
    : "min-h-11 text-primary";
  const icon = (
    <Bookmark
      aria-hidden="true"
      className={saved ? "fill-current" : undefined}
    />
  );
  if (!connected) {
    const loginLabel = "Se connecter pour ajouter aux favoris";
    return (
      <Link
        href={loginHref(returnTo)}
        className={buttonVariants({ variant: "outline", className })}
        aria-label={loginLabel}
        title={compact ? loginLabel : undefined}
      >
        {icon}
        {!compact && loginLabel}
      </Link>
    );
  }
  return (
    <form action={action} className={compact ? "shrink-0" : undefined}>
      <Button
        type="submit"
        variant="outline"
        disabled={pending}
        aria-label={label}
        title={compact ? label : undefined}
        className={className}
      >
        {icon}
        {!compact && label}
      </Button>
      {error && (
        <p role="alert" className="mt-2 max-w-36 text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
