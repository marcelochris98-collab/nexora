import type { HTMLAttributes } from "react";
import { cn } from "cn";

type SectionHeadingProps = HTMLAttributes<HTMLDivElement> & {
  eyebrow?: string;
  title: string;
  description?: string;
  headingId?: string;
};

export function SectionHeading({
  className,
  description,
  eyebrow,
  headingId,
  title,
  ...props
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl", className)} {...props}>
      {eyebrow ? (
        <p className="mb-3 text-sm font-semibold tracking-wide text-primary">
          {eyebrow}
        </p>
      ) : null}
      <h2
        className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
        id={headingId}
      >
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
