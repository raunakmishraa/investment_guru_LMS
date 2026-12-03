import { requireSession } from "./supabase-client.js";

const VIDEO_WORKER_URL = "https://YOUR_VIDEO_WORKER.YOUR_SUBDOMAIN.workers.dev";

/**
 * Attach an authorised lesson stream to a native <video> element.
 * The access token is sent in the Authorization header; no permanent R2 URL is exposed.
 * Re-authorise after a session refresh rather than persisting a playback URL.
 */
export async function playProtectedLesson(videoElement, lessonId) {
  const session = await requireSession();
  const endpoint = `${VIDEO_WORKER_URL}/api/lessons/${encodeURIComponent(lessonId)}/stream`;

  // Native HTMLMediaElement cannot set custom Authorization headers. Use a short-lived
  // same-origin playback proxy/session cookie for production HLS, or use a JS player
  // capable of attaching headers (for example, hls.js for HLS). This helper uses fetch
  // and a blob URL for short MP4 lessons; large files should use an authenticated player
  // integration to avoid buffering the entire file in memory.
  const response = await fetch(endpoint, {
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (!response.ok) throw new Error(response.status === 401 ? "Please sign in again." : "You do not have access to this lesson.");

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const previous = videoElement.dataset.objectUrl;
  if (previous) URL.revokeObjectURL(previous);
  videoElement.dataset.objectUrl = objectUrl;
  videoElement.src = objectUrl;
  await videoElement.play();
  return () => {
    videoElement.pause();
    videoElement.removeAttribute("src");
    videoElement.load();
    URL.revokeObjectURL(objectUrl);
    delete videoElement.dataset.objectUrl;
  };
}
