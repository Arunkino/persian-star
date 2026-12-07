Real photos and generated placeholders live side by side here.
Filenames encode each image's dimensions (…-1200x1200.webp).

Replacing an image: save it under a NEW filename (add -v2, -v3, … before the
size, e.g. product-foo-v2-1200x1200.webp), update its src (src/data/*.json, or
src/components/sections/hero.tsx for hero slides), and delete the old file.
Do not overwrite a file in place: Next.js caches optimised images by URL
(4 hours by default in Next 16), so a file replaced under the same name keeps
showing the old picture until that cache expires.
