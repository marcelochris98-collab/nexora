function AuthCorner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 520 180" className={className}>
      <path d="M0 0h520v102C322 152 163 42 0 0Z" className="fill-secondary" />
      <path d="M153 0h367v180C360 168 274 59 153 0Z" className="fill-primary" />
      <path
        d="M153 0h367v111c-64 21-128 16-194-3C253 58 203 24 153 0Z"
        className="fill-foreground/70"
      />
    </svg>
  );
}

function AuthEdgeLines({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 510 322" className={className}>
      <path
        d="M0 275c86-96 163-132 245-160C350 79 400 52 447 0M0 322c89-113 173-152 252-179C369 103 431 64 488 0"
        className="fill-none stroke-border/80"
      />
    </svg>
  );
}

export function AuthBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <AuthCorner className="absolute right-0 top-0 w-[clamp(8rem,33vw,35rem)]" />
      <AuthCorner className="absolute bottom-0 left-0 w-[clamp(8rem,33vw,35rem)] rotate-180" />
      <AuthEdgeLines className="absolute left-0 top-0 w-[clamp(7rem,32vw,32rem)]" />
      <AuthEdgeLines className="absolute bottom-0 right-0 w-[clamp(7rem,32vw,32rem)] rotate-180" />
      <div className="absolute left-[2.25vw] top-[3vh] h-8 w-12 bg-[radial-gradient(circle,#bcc4c1_1.25px,transparent_1.65px)] bg-size-[12px_12px] sm:h-16 sm:w-25 sm:bg-size-[20px_20px]" />
      <div className="absolute bottom-[3vh] right-[2.25vw] h-8 w-12 bg-[radial-gradient(circle,#bcc4c1_1.25px,transparent_1.65px)] bg-size-[12px_12px] sm:h-16 sm:w-25 sm:bg-size-[20px_20px]" />
    </div>
  );
}
