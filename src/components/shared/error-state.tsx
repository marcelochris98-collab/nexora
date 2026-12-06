import type { ReactNode } from "react";

type ErrorStateProps = {
  title: string;
  description: string;
  action?: ReactNode;
};

export function ErrorState({ action, description, title }: ErrorStateProps) {
  return (
    <section
      aria-live="assertive"
      className="rounded-xl border border-destructive/30 bg-destructive/5 p-5"
      role="alert"
    >
      <h2 className="font-heading text-lg font-semibold text-destructive">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-6 text-foreground">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </section>
  );
}
