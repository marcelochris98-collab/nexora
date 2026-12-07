import { useId } from "react";
import { brandConfig } from "@/config/brand";

export function AuthLogo() {
  const id = useId();
  const source = `${id}-source`;
  const monogram = `${id}-monogram`;
  const wordmark = `${id}-wordmark`;

  return (
    <svg
      viewBox="0 0 1032 272"
      role="img"
      aria-label={brandConfig.name}
      className="block h-auto w-40 sm:w-52 lg:w-56"
    >
      <defs>
        <image
          id={source}
          href={brandConfig.assets.logoHorizontal}
          width="1045"
          height="288"
        />
        {/* Key out the pale PNG backdrop in both crops. */}
        <filter id={monogram} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 -5 0 4.6"
          />
        </filter>
        <filter id={wordmark} colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 -5 0 4.6"
          />
        </filter>
      </defs>
      <svg width="325" height="272" viewBox="0 0 325 272" overflow="hidden">
        <use href={`#${source}`} filter={`url(#${monogram})`} />
      </svg>
      <svg
        x="355"
        y="61"
        width="677"
        height="149"
        viewBox="368 39 677 149"
        overflow="hidden"
      >
        <use href={`#${source}`} filter={`url(#${wordmark})`} />
      </svg>
    </svg>
  );
}
