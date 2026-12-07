import { cn } from "@/lib/utils";
import type { Brand } from "@/types";

/**
 * Text wordmark for a brand, used for our own brands (VIPEX, ViSafe) in the
 * red accent so they stand out next to partner logos (see BrandLogo).
 */
export function BrandWordmark({
  brand,
  className,
}: {
  brand: Brand;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-display font-bold uppercase leading-none tracking-[0.06em] transition-colors duration-300",
        brand.isOwnBrand
          ? "text-vipex"
          : "text-current opacity-60 hover:opacity-100",
        className,
      )}
    >
      {brand.name}
    </span>
  );
}
