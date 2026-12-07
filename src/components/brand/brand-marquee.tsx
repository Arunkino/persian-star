import { cn } from "@/lib/utils";
import { BrandWordmark } from "@/components/brand/brand-wordmark";
import { BrandLogo } from "@/components/brand/brand-logo";
import type { Brand } from "@/types";

/**
 * Infinite horizontal trust strip. Content is duplicated once and translated
 * -50% so the loop is seamless; pauses on hover, halts under reduced-motion.
 */
export function BrandMarquee({
  brands,
  className,
  duration = "42s",
}: {
  brands: Brand[];
  className?: string;
  duration?: string;
}) {
  const row = [...brands, ...brands];
  return (
    <div
      className={cn(
        "group/marquee relative overflow-hidden",
        // Fade edges into the background
        "[mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
        className,
      )}
    >
      <ul
        className="animate-marquee flex w-max items-center gap-x-8 sm:gap-x-12"
        style={{ ["--marquee-duration" as string]: duration }}
      >
        {row.map((brand, i) => (
          <li key={`${brand.id}-${i}`} aria-hidden={i >= brands.length}>
            {brand.isOwnBrand ? (
              <BrandWordmark brand={brand} className="px-4 text-2xl sm:text-3xl" />
            ) : (
              // Logo canvases carry their own side padding, hence the tighter gap.
              <BrandLogo brand={brand} className="h-12 w-auto sm:h-14" sizes="168px" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
