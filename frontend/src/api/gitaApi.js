// MANUAL SETTING: paste your deployed Render backend URL here, keeping /api at the end.
// Example: const BACKEND_URL = "https://bhagavad-gita-api.onrender.com/api";
// Leave it empty to use the local Vite proxy (http://localhost:8000).
const BACKEND_URL = "";

const BASE = BACKEND_URL || "/api";

export async function fetchChapters() {
  const res = await fetch(`${BASE}/chapters`);
  if (!res.ok) throw new Error("Failed to fetch chapters");
  return res.json();
}

export async function fetchChapterDetail(chapterNumber) {
  const res = await fetch(`${BASE}/chapters/${chapterNumber}`);
  if (!res.ok) throw new Error("Failed to fetch chapter");
  return res.json();
}

export async function fetchSingleVerse(chapterNumber, verseNumber) {
  const res = await fetch(`${BASE}/verses/${chapterNumber}/${verseNumber}`);
  if (!res.ok) throw new Error("Failed to fetch verse");
  return res.json();
}

export async function searchVerses(query) {
  const res = await fetch(`${BASE}/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error("Search failed");
  return res.json();
}

export async function askGita(question, language) {
  const res = await fetch(`${BASE}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, language }),
  });
  if (!res.ok) throw new Error("Failed to get guidance");
  return res.json();
}

export async function fetchTTSAudioUrl(
  text,
  lang,
  cacheKey = null,
  voiceGender = "male",
  style = "meditative"
) {
  const res = await fetch(`${BASE}/tts`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      lang,
      voice_gender: voiceGender,
      style,
      cache_key: cacheKey,
    }),
  });
  if (!res.ok) throw new Error("TTS failed");
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
