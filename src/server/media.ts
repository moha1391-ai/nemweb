// Uploaded images. The browser compresses before upload (src/lib/image.ts); the server
// trusts nothing it is told: the type comes from the file's own bytes, and only raster
// formats are accepted (no SVG, which can carry scripts).
import { and, count, eq, sum } from "drizzle-orm";
import { getDb, schema } from "./db";

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const MAX_IMAGES_PER_USER = 300;
export const MAX_BYTES_PER_USER = 150 * 1024 * 1024;

export function sniffImage(buf: Uint8Array): "image/jpeg" | "image/png" | "image/webp" | null {
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "image/png";
  const ascii = (from: number, to: number) => String.fromCharCode(...buf.subarray(from, to));
  if (buf.length > 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export type UploadResult = { ok: true; id: string } | { ok: false; error: string };

export async function saveImage(userId: string, b64: string, size?: { width: number; height: number }): Promise<UploadResult> {
  const buf = Buffer.from(b64, "base64");
  if (!buf.length) return { ok: false, error: "Filen er tom." };
  if (buf.length > MAX_IMAGE_BYTES) return { ok: false, error: "Billedet er for stort (maks 3 MB efter komprimering)." };
  const mime = sniffImage(buf);
  if (!mime) return { ok: false, error: "Filtypen understøttes ikke. Brug JPG, PNG eller WebP." };
  const db = await getDb();
  const [used] = await db.select({ n: count(), bytes: sum(schema.media.bytes) }).from(schema.media).where(eq(schema.media.userId, userId));
  if ((used?.n ?? 0) >= MAX_IMAGES_PER_USER || Number(used?.bytes ?? 0) + buf.length > MAX_BYTES_PER_USER)
    return { ok: false, error: "Du har nået grænsen for billeder. Kontakt os, hvis du har brug for mere plads." };
  const [row] = await db
    .insert(schema.media)
    .values({ userId, mime, dataB64: buf.toString("base64"), bytes: buf.length, width: size?.width ?? null, height: size?.height ?? null })
    .returning({ id: schema.media.id });
  return { ok: true, id: row!.id };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function loadImage(id: string): Promise<{ mime: string; body: Buffer } | null> {
  if (!UUID.test(id)) return null;
  const db = await getDb();
  const [row] = await db.select({ mime: schema.media.mime, dataB64: schema.media.dataB64 }).from(schema.media).where(eq(schema.media.id, id));
  return row ? { mime: row.mime, body: Buffer.from(row.dataB64, "base64") } : null;
}

export async function deleteImage(userId: string, id: string) {
  if (!UUID.test(id)) return;
  const db = await getDb();
  await db.delete(schema.media).where(and(eq(schema.media.id, id), eq(schema.media.userId, userId)));
}

// GET /media/<id>: images are public (they are shown on public websites); ids are
// random UUIDs and never change, so they can be cached forever.
export async function serveMedia(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  const m = /^\/media\/([0-9a-f-]{36})$/.exec(url.pathname);
  if (!m || (request.method !== "GET" && request.method !== "HEAD")) return null;
  const img = await loadImage(m[1]!);
  if (!img) return new Response("Ikke fundet", { status: 404 });
  return new Response(request.method === "HEAD" ? null : new Uint8Array(img.body), {
    headers: {
      "content-type": img.mime,
      "content-length": String(img.body.length),
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
