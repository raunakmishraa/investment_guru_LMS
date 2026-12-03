import { requireSession } from "./supabase-client.js";

const VIDEO_WORKER_URL = "https://YOUR_VIDEO_WORKER.YOUR_DOMAIN";

/**
 * Authorise one lesson and attach its short-lived HttpOnly cookie to a native video element.
 * Map the Worker to a same-site subdomain (e.g. media.example.com) so the browser accepts
 * the Secure, SameSite=Strict cookie for media requests.
 */
export async function playProtectedLesson(videoElement, lessonId) {
  const session = await requireSession();
  const base = VIDEO_WORKER_URL.replace(/\/$/, "");
  const sessionResponse = await fetch(`${base}/api/lessons/${encodeURIComponent(lessonId)}/session`, {
    method: "POST",
    credentials: "include",
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (!sessionResponse.ok) {
    throw new Error(sessionResponse.status === 401
      ? "Please sign in again."
      : "You do not have access to this lesson.");
  }

  // Native video requests automatically include the path-scoped HttpOnly cookie.
  videoElement.crossOrigin = "use-credentials";
  videoElement.src = `${base}/api/lessons/${encodeURIComponent(lessonId)}/stream`;
  await videoElement.play();

  return () => {
    videoElement.pause();
    videoElement.removeAttribute("src");
    videoElement.load();
  };
}
