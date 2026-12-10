export function CompanyAcceptance({ status }: { status: string }) {
  const labels: Record<string, string> = {
    ACCEPTED: "Candidatures spontanées acceptées",
    NOT_ACCEPTED: "Candidatures spontanées non acceptées",
    UNKNOWN: "Acceptation non confirmée",
  };
  const label = Object.hasOwn(labels, status) ? labels[status] : labels.UNKNOWN;
  return (
    <p
      className={`w-fit rounded-lg px-3 py-1.5 text-sm font-semibold ${status === "ACCEPTED" ? "bg-primary/10 text-primary" : "bg-muted text-foreground"}`}
    >
      {label}
    </p>
  );
}
