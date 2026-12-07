import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Brand } from "@/types";

/**
 * A partner brand's real logo. The artwork sits centred on a transparent 3:1
 * canvas with the padding baked in, so different logo shapes look evenly
 * weighted side by side: size it by width (or height) and let it scale.
 */
export function BrandLogo({
  brand,
  className,
  sizes = "240px",
}: {
  brand: Brand;
  className?: string;
  sizes?: string;
}) {
  return (
    <Image
      src={brand.logo.src}
      alt={brand.logo.alt}
      width={brand.logo.width}
      height={brand.logo.height}
      sizes={sizes}
      className={cn("h-auto w-full", className)}
    />
  );
}
