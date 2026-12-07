import { cn } from "cn";
import { useId } from "react";
import { brandConfig } from "@/config/brand";

export function AuthLogo({
  onLight = false,
  className,
}: {
  onLight?: boolean;
  className?: string;
}) {
  const id = useId();
  const source = `${id}-source`;
  const originalColors = `${id}-original`;
  const whiteWordmark = `${id}-white`;

  return (
    <svg
      viewBox="0 0 1032 272"
      role="img"
      aria-label={brandConfig.name}
      className={cn("block h-auto", className)}
    >
      <defs>
        <image
          id={source}
          href={brandConfig.assets.logoHorizontal}
          width="1045"
          height="288"
        />
        {/* Key out the pale PNG backdrop in both crops. */}
        <filter id={originalColors} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 -5 0 4.6"
          />
        </filter>
        <filter id={whiteWordmark} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 -5 0 4.6"
          />
        </filter>
      </defs>
      <svg width="325" height="272" viewBox="0 0 325 272" overflow="hidden">
        <use href={`#${source}`} filter={`url(#${originalColors})`} />
      </svg>
      <svg
        x="355"
        y="61"
        width="677"
        height="149"
        viewBox="368 39 677 149"
        overflow="hidden"
      >
        <use
          href={`#${source}`}
          filter={`url(#${onLight ? originalColors : whiteWordmark})`}
        />
      </svg>
    </svg>
  );
}
