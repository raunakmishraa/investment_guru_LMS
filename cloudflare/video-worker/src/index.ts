interface Env {
  VIDEOS: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  PLAYBACK_TOKEN_SECRET: string;
  ALLOWED_ORIGIN: string;
}
type PlaybackClaims = { lessonId: string; userId: string; objectKey: string; exp: number };
const COOKIE = "ig_playback";

const cors = (env: Env) => ({
  "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
  "Access-Control-Allow-Credentials": "true",
  "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Range, Content-Type",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
  "Vary": "Origin",
});
function respond(body: BodyInit | null, status: number, env: Env, headers: HeadersInit = {}) {
  const result = new Headers(cors(env));
  new Headers(headers).forEach((value, key) => result.set(key, value));
  return new Response(body, { status, headers: result });
}
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
function base64UrlToBytes(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function base64UrlToText(value: string): string {
  return new TextDecoder().decode(base64UrlToBytes(value));
}
async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function issuePlaybackToken(claims: PlaybackClaims, secret: string): Promise<string> {
  const payload = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(claims)));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(secret), new TextEncoder().encode(payload));
  return payload + "." + bytesToBase64Url(new Uint8Array(signature));
}
async function readPlaybackToken(token: string, secret: string): Promise<PlaybackClaims | null> {
  const [payload, signature, extra] = token.split(".");
  if (!payload || !signature || extra) return null;
  try {
    const valid = await crypto.subtle.verify("HMAC", await hmacKey(secret),
      base64UrlToBytes(signature), new TextEncoder().encode(payload));
    if (!valid) return null;
    const claims = JSON.parse(base64UrlToText(payload)) as PlaybackClaims;
    if (!claims.lessonId || !claims.userId || !claims.objectKey ||
        !Number.isInteger(claims.exp) || claims.exp <= Math.floor(Date.now() / 1000)) return null;
    // Do not allow a signed token to reference a path outside the expected private prefix.
    if (claims.objectKey.startsWith("/") || claims.objectKey.split("/").includes("..")) return null;
    return claims;
  } catch { return null; }
}
function readCookie(request: Request): string | null {
  const cookies = request.headers.get("Cookie") ?? "";
  const item = cookies.split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE + "="));
  return item ? decodeURIComponent(item.slice(COOKIE.length + 1)) : null;
}
async function authenticate(request: Request, env: Env): Promise<string | null> {
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  const authResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: authorization },
  });
  if (!authResponse.ok) return null;
  const user = await authResponse.json() as { id?: string };
  return user.id ?? null;
}
async function getAuthorisedLesson(request: Request, env: Env, lessonId: string) {
  const authorization = request.headers.get("Authorization")!;
  const endpoint = new URL(`${env.SUPABASE_URL}/rest/v1/lessons`);
  endpoint.searchParams.set("id", `eq.${lessonId}`);
  endpoint.searchParams.set("select", "id,video_object_key,published");
  const result = await fetch(endpoint, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: authorization, Accept: "application/json" },
  });
  if (!result.ok) throw new Error("LESSON_LOOKUP_FAILED");
  const lessons = await result.json() as Array<{
    id: string; video_object_key: string | null; published: boolean;
  }>;
  const lesson = lessons[0] ?? null;
  return lesson?.published && lesson.video_object_key ? lesson : null;
}
function parseRange(value: string | null, size: number): { offset: number; length: number } | null | "invalid" {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
  if (!match || (!match[1] && !match[2])) return "invalid";
  let start: number; let end: number;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix); end = size - 1;
  } else {
    start = Number(match[1]); end = match[2] ? Number(match[2]) : size - 1;
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || start >= size) return "invalid";
  end = Math.min(end, size - 1);
  return { offset: start, length: end - start + 1 };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    if (origin && origin !== env.ALLOWED_ORIGIN) return respond("Origin not allowed", 403, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });

    const url = new URL(request.url);
    const sessionMatch = /^\/api\/lessons\/([0-9a-f-]{36})\/session$/i.exec(url.pathname);
    const streamMatch = /^\/api\/lessons\/([0-9a-f-]{36})\/stream$/i.exec(url.pathname);

    if (sessionMatch && request.method === "POST") {
      const userId = await authenticate(request, env);
      if (!userId) return respond("Unauthorized", 401, env);
      let lesson;
      try { lesson = await getAuthorisedLesson(request, env, sessionMatch[1]); }
      catch { return respond("Unable to verify lesson access", 502, env); }
      if (!lesson) return respond("Lesson not found or access denied", 404, env);

      const expiresAt = Math.floor(Date.now() / 1000) + 300;
      const token = await issuePlaybackToken({
        lessonId: lesson.id, userId, objectKey: lesson.video_object_key!, exp: expiresAt,
      }, env.PLAYBACK_TOKEN_SECRET);
      const cookie = `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=Strict; Path=/api/lessons/${lesson.id}/stream; Max-Age=300`;
      return respond(JSON.stringify({ success: true, expires_at: expiresAt }), 200, env, {
        "Content-Type": "application/json", "Cache-Control": "no-store", "Set-Cookie": cookie,
      });
    }

    if (!streamMatch || (request.method !== "GET" && request.method !== "HEAD")) {
      return respond("Not found", 404, env);
    }
    const lessonId = streamMatch[1];
    const token = readCookie(request);
    const claims = token ? await readPlaybackToken(token, env.PLAYBACK_TOKEN_SECRET) : null;
    if (!claims || claims.lessonId !== lessonId) return respond("Playback session expired or missing", 401, env);

    const object = await env.VIDEOS.head(claims.objectKey);
    if (!object) return respond("Video not found", 404, env);
    const range = parseRange(request.headers.get("Range"), object.size);
    if (range === "invalid") {
      return respond(null, 416, env, { "Content-Range": `bytes */${object.size}`, "Accept-Ranges": "bytes" });
    }
    const options = range ? { range: { offset: range.offset, length: range.length } } : undefined;
    const video = await env.VIDEOS.get(claims.objectKey, options);
    if (!video) return respond("Video not found", 404, env);

    const headers = new Headers({
      "Content-Type": object.httpMetadata?.contentType ?? "video/mp4",
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    });
    if (range) {
      headers.set("Content-Range", `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`);
      headers.set("Content-Length", String(range.length));
    } else {
      headers.set("Content-Length", String(object.size));
    }
    if (request.method === "HEAD") return respond(null, range ? 206 : 200, env, headers);
    return respond(video.body, range ? 206 : 200, env, headers);
  },
};
