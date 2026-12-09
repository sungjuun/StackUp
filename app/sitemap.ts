import { base, cards, books, releases } from "@/lib/catalog";
export default function sitemap() {
  return [
    "/",
    "/articles",
    "/books",
    "/patch-notes",
    ...cards.map((a) => "/articles/" + a.slug),
    ...books.map((b) => "/books/" + b.slug),
    ...releases.map((r) => "/patch-notes/" + r.version),
  ].map((path) => ({ url: new URL(path, base).href }));
}
