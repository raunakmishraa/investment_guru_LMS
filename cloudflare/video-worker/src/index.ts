interface Env {
  VIDEOS: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  ALLOWED_ORIGIN: string;
}

const cors = (env: Env) => ({
  "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Range",
  "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
  "Vary": "Origin",
});

function response(body: BodyInit | null, status: number, env: Env, headers: HeadersInit = {}) {
  const result = new Headers(cors(env));
  new Headers(headers).forEach((value, key) => result.set(key, value));
  return new Response(body, { status, headers: result });
}

async function authenticate(request: Request, env: Env): Promise<string | null> {
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return null;

  // Ask Supabase Auth to validate the access token; do not trust unverified JWT claims.
  const authResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: authorization,
    },
  });
  if (!authResponse.ok) return null;
  const user = await authResponse.json() as { id?: string };
  return user.id ?? null;
}

async function getLesson(request: Request, env: Env, lessonId: string) {
  const authorization = request.headers.get("Authorization")!;
  const endpoint = new URL(`${env.SUPABASE_URL}/rest/v1/lessons`);
  endpoint.searchParams.set("id", `eq.${lessonId}`);
  endpoint.searchParams.set("select", "id,title,video_object_key,course_id,is_preview,published");

  // Forward the user's JWT so Postgres RLS—not a service-role key—decides access.
  const result = await fetch(endpoint, {
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: authorization,
      Accept: "application/json",
    },
  });
  if (!result.ok) throw new Error("LESSON_LOOKUP_FAILED");
  const lessons = await result.json() as Array<{
    id: string; title: string; video_object_key: string | null;
    course_id: string; is_preview: boolean; published: boolean;
  }>;
  return lessons[0] ?? null;
}

function parseRange(value: string | null, size: number): { offset: number; length: number } | null | "invalid" {
  if (!value) return null;
  const match = /^bytes=(\d*)-(\d*)$/.exec(value.trim());
  if (!match || (!match[1] && !match[2])) return "invalid";
  let start: number;
  let end: number;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return "invalid";
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : size - 1;
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || start >= size) return "invalid";
  end = Math.min(end, size - 1);
  return { offset: start, length: end - start + 1 };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(env) });
    if (request.method !== "GET" && request.method !== "HEAD") {
      return response("Method not allowed", 405, env, { Allow: "GET, HEAD, OPTIONS" });
    }

    const url = new URL(request.url);
    const match = /^\/api\/lessons\/([0-9a-f-]{36})\/stream$/i.exec(url.pathname);
    if (!match) return response("Not found", 404, env);

    const userId = await authenticate(request, env);
    if (!userId) return response("Unauthorized", 401, env);

    let lesson;
    try {
      lesson = await getLesson(request, env, match[1]);
    } catch {
      return response("Unable to verify lesson access", 502, env);
    }
    // A missing row is intentionally indistinguishable from an inaccessible lesson (RLS).
    if (!lesson || !lesson.published || !lesson.video_object_key) return response("Lesson not found", 404, env);

    const object = await env.VIDEOS.head(lesson.video_object_key);
    if (!object) return response("Video not found", 404, env);

    const range = parseRange(request.headers.get("Range"), object.size);
    if (range === "invalid") {
      return response(null, 416, env, {
        "Content-Range": `bytes */${object.size}`,
        "Accept-Ranges": "bytes",
      });
    }

    const options = range ? { range: { offset: range.offset, length: range.length } } : undefined;
    const video = await env.VIDEOS.get(lesson.video_object_key, options);
    if (!video) return response("Video not found", 404, env);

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
    if (request.method === "HEAD") return response(null, range ? 206 : 200, env, headers);
    return response(video.body, range ? 206 : 200, env, headers);
  },
};
