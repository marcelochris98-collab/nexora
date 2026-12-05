import { LoaderCircle } from "lucide-react";

type LoadingStateProps = {
  label?: string;
};

export function LoadingState({
  label = "Chargement en cours…",
}: LoadingStateProps) {
  return (
    <div
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-border bg-card p-5 text-muted-foreground"
      role="status"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-5 animate-spin text-primary motion-reduce:animate-none"
      />
      <span>{label}</span>
    </div>
  );
}
