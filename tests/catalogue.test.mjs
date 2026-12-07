/**
 * Catalogue integrity checks: every product resolves, every image referenced
 * by the data exists at its declared size, and catalogue rules hold.
 *
 *   npm test
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = async (rel) =>
  JSON.parse(await readFile(join(root, "src/data", rel), "utf8"));

const [products, brands, categories] = await Promise.all([
  readJson("products.json"),
  readJson("brands.json"),
  readJson("categories.json"),
]);
const brandById = new Map(brands.map((b) => [b.id, b]));
const categoryIds = new Set(categories.map((c) => c.id));

async function assertImage(img, context) {
  const file = join(root, "public", img.src);
  await assert.doesNotReject(access(file), `${context}: missing ${img.src}`);
  const meta = await sharp(file).metadata();
  assert.equal(meta.width, img.width, `${context}: ${img.src} width`);
  assert.equal(meta.height, img.height, `${context}: ${img.src} height`);
}

test("product ids and slugs are unique", () => {
  const ids = products.map((p) => p.id);
  const slugs = products.map((p) => p.slug);
  assert.equal(new Set(ids).size, ids.length, "duplicate product id");
  assert.equal(new Set(slugs).size, slugs.length, "duplicate product slug");
});

test("every product references a known brand and category", () => {
  for (const p of products) {
    assert.ok(brandById.has(p.brandId), `${p.id}: unknown brand ${p.brandId}`);
    assert.ok(categoryIds.has(p.categoryId), `${p.id}: unknown category ${p.categoryId}`);
  }
});

test("every product has an image, key specs, and features", () => {
  for (const p of products) {
    assert.ok(p.images.length > 0, `${p.id}: no images`);
    assert.ok(p.keySpecs.length > 0, `${p.id}: no key specs`);
    assert.ok(p.features.length > 0, `${p.id}: no features`);
  }
});

test("every product image exists at its declared size", async () => {
  for (const p of products) {
    for (const img of p.images) await assertImage(img, p.id);
  }
});

test("every category and brand image exists at its declared size", async () => {
  for (const c of categories) await assertImage(c.image, c.id);
  for (const b of brands.filter((b) => b.isOwnBrand)) await assertImage(b.logo, b.id);
});

test("every hero carousel slide exists at its size", async () => {
  const hero = await readFile(join(root, "src/components/sections/hero.tsx"), "utf8");
  const srcs = [...hero.matchAll(/"(\/images\/hero\/[^"]+-(\d+)x(\d+)\.webp)"/g)];
  assert.ok(srcs.length >= 2, "hero should have at least two slides");
  for (const [, src, w, h] of srcs) {
    await assertImage({ src, width: Number(w), height: Number(h) }, "hero");
  }
});

test("no product image file is left unreferenced", async () => {
  // Replaced photos get a new name (-v2 …), so the old file must be removed.
  const used = new Set(products.flatMap((p) => p.images.map((i) => i.src)));
  const files = await readdir(join(root, "public/images/products"));
  const orphans = files
    .filter((f) => f.endsWith(".webp"))
    .map((f) => `/images/products/${f}`)
    .filter((src) => !used.has(src));
  assert.deepEqual(orphans, []);
});

test("VIPEX carries no power tools", () => {
  const vipexPower = products.filter(
    (p) => p.brandId === "vipex" && p.categoryId === "power-tools",
  );
  assert.deepEqual(vipexPower.map((p) => p.id), []);
});

test("homepage has four featured products, including an own-brand one", () => {
  const featured = products.filter((p) => p.featured);
  assert.ok(featured.length >= 4, `only ${featured.length} featured products`);
  // The VIPEX spotlight section needs a featured own-brand product to show.
  assert.ok(
    featured.slice(0, 4).some((p) => brandById.get(p.brandId)?.isOwnBrand),
    "no own-brand product among the first four featured",
  );
});

test("the VIPEX measuring tape replaces the wrench set in hand tools", () => {
  const ids = products.filter((p) => p.categoryId === "hand-tools").map((p) => p.id);
  assert.ok(ids.includes("vipex-v5mt"), "VIPEX V5MT tape missing from hand tools");
  assert.ok(!ids.includes("vipex-cws-24"), "VIPEX wrench set should be removed");
});

test("unavailable VIPEX items are not listed", () => {
  const ids = new Set(products.map((p) => p.id));
  for (const id of ["vipex-cut45", "vipex-ll360", "vipex-cws-24"]) {
    assert.ok(!ids.has(id), `${id} should be removed`);
  }
});

test("VIPEX HSS-Cobalt drill bits are listed in accessories, 2–12 mm", () => {
  const bits = products.find((p) => p.id === "vipex-hss-co-drill-bits");
  assert.ok(bits, "cobalt drill bits missing");
  assert.equal(bits.brandId, "vipex");
  assert.equal(bits.categoryId, "accessories");
  const sizes = bits.keySpecs.find((s) => s.label === "Sizes");
  assert.deepEqual([sizes?.value, sizes?.unit], ["2–12", "mm"]);
});
