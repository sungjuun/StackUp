import { article } from "@/lib/catalog";
import { save } from "@/lib/db.mjs";
import { z } from "zod";
export const runtime = "nodejs";
const input = z.object({
  slug: z.string(),
  message: z.string().max(1000).trim().min(1),
});
export async function POST(req: Request) {
  const fail = (status: number) => Response.json({ ok: false }, { status });
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return fail(415);
  const reader = req.body?.getReader();
  if (!reader) return fail(400);
  const decoder = new TextDecoder();
  let raw = "",
    size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 8192) {
        await reader.cancel();
        return fail(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch {
    return fail(400);
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400);
  }
  const result = input.safeParse(body);
  if (!result.success) return fail(400);
  const { slug, message } = result.data;
  if (!article(slug)) return fail(404);
  try {
    save(slug, message);
    return Response.json({ ok: true }, { status: 201 });
  } catch {
    return fail(503);
  }
}
