export interface TranscriptSegment {
  text: string;
  duration: number;
  offset: number;
}

export interface VideoMetadata {
  title: string;
  channel: string;
  thumbnailUrl: string;
  durationStr: string;
  videoId: string;
}

const NOISE_PATTERNS = [
  /\[Music\]/gi,
  /\[Applause\]/gi,
  /\[Laughter\]/gi,
  /\[Music Playing\]/gi,
  /\[Inaudible\]/gi,
  /\[MUSIC\]/g,
];

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=)([\w-]{11})/,
    /(?:youtu\.be\/)([\w-]{11})/,
    /(?:youtube\.com\/embed\/)([\w-]{11})/,
    /(?:youtube\.com\/v\/)([\w-]{11})/,
    /(?:youtube\.com\/shorts\/)([\w-]{11})/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }

  const trimmed = url.trim();
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;

  return null;
}

export async function fetchMetadata(videoId: string): Promise<VideoMetadata> {
  const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
  const res = await fetch(oembedUrl);

  if (!res.ok) {
    throw new Error("Could not fetch video metadata. The video may be private or unavailable.");
  }

  const data = await res.json();

  return {
    title: data.title || "Unknown Title",
    channel: data.author_name || "Unknown Channel",
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    durationStr: "",
    videoId,
  };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec)))
    .replace(/\n/g, " ");
}

function parseTranscriptXml(xml: string): TranscriptSegment[] {
  const segments: TranscriptSegment[] = [];
  const regex = /<text start="([^"]*)" dur="([^"]*)"[^>]*>([\s\S]*?)<\/text>/g;
  let match;

  while ((match = regex.exec(xml)) !== null) {
    const text = decodeHtmlEntities(match[3]).trim();
    if (text) {
      segments.push({
        offset: parseFloat(match[1]),
        duration: parseFloat(match[2]),
        text,
      });
    }
  }

  return segments;
}

// Method 1: YouTube Innertube API with IOS client (works on Vercel)
async function fetchTranscriptViaInnertube(videoId: string): Promise<TranscriptSegment[]> {
  // Use the IOS client which returns captions even when WEB client blocks them
  const innertubeUrl = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";

  const playerRes = await fetch(innertubeUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": "com.google.ios.youtube/19.29.1 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X)",
      "Origin": "https://www.youtube.com",
    },
    body: JSON.stringify({
      videoId,
      context: {
        client: {
          clientName: "IOS",
          clientVersion: "19.29.1",
          deviceMake: "Apple",
          deviceModel: "iPhone16,2",
          hl: "en",
          gl: "US",
        },
      },
    }),
  });

  if (!playerRes.ok) {
    throw new Error("Innertube player API request failed");
  }

  const playerData = await playerRes.json();

  if (playerData?.playabilityStatus?.status !== "OK") {
    throw new Error(`Video not playable: ${playerData?.playabilityStatus?.status || "unknown"}`);
  }

  const captions = playerData?.captions?.playerCaptionsTracklistRenderer?.captionTracks;
  if (!captions || captions.length === 0) {
    throw new Error("No captions available for this video");
  }

  // Prefer manual English captions, then auto-generated English, then first available
  let captionTrack = captions.find(
    (t: { languageCode: string; kind?: string }) => t.languageCode === "en" && t.kind !== "asr"
  );
  if (!captionTrack) {
    captionTrack = captions.find(
      (t: { languageCode: string }) => t.languageCode === "en"
    );
  }
  if (!captionTrack) {
    captionTrack = captions.find(
      (t: { languageCode: string }) => t.languageCode.startsWith("en")
    );
  }
  if (!captionTrack) {
    captionTrack = captions[0];
  }

  if (!captionTrack?.baseUrl) {
    throw new Error("No caption URL found");
  }

  // The IOS client returns srv1 format by default - fetch it
  const captionRes = await fetch(captionTrack.baseUrl, {
    headers: {
      "User-Agent": "com.google.ios.youtube/19.29.1 (iPhone16,2; U; CPU iOS 17_5_1 like Mac OS X)",
    },
  });

  if (!captionRes.ok) {
    throw new Error("Failed to fetch captions data");
  }

  const xml = await captionRes.text();

  if (!xml || xml.length < 50) {
    throw new Error("Caption response was empty");
  }

  // The IOS client returns srv1 format: <text start="..." dur="...">...</text>
  let segments = parseTranscriptXml(xml);

  // Fallback: try srv3 format <p t="..." d="...">...</p>
  if (segments.length === 0) {
    const srv3Regex = /<p t="(\d+)" d="(\d+)"[^>]*>([\s\S]*?)<\/p>/g;
    let srv3Match;
    while ((srv3Match = srv3Regex.exec(xml)) !== null) {
      const text = decodeHtmlEntities(srv3Match[3].replace(/<[^>]+>/g, "")).trim();
      if (text) {
        segments.push({
          offset: parseInt(srv3Match[1]) / 1000,
          duration: parseInt(srv3Match[2]) / 1000,
          text,
        });
      }
    }
  }

  if (segments.length === 0) {
    throw new Error("Parsed transcript was empty");
  }

  return segments;
}

// Method 2: yt-dlp CLI fallback (local dev only)
async function fetchTranscriptViaDlp(videoId: string): Promise<TranscriptSegment[]> {
  const { execSync } = await import("child_process");
  const os = await import("os");
  const fs = await import("fs");
  const path = await import("path");

  const tmpDir = os.tmpdir();
  const outPath = path.join(tmpDir, `tldw_${videoId}_${Date.now()}`);

  try {
    execSync(
      `yt-dlp --write-auto-sub --sub-lang en --skip-download --sub-format srv1 -o "${outPath}" "https://www.youtube.com/watch?v=${videoId}" 2>/dev/null`,
      { timeout: 30000 }
    );
  } catch {
    throw new Error("yt-dlp failed or is not installed");
  }

  const subFile = `${outPath}.en.srv1`;
  if (!fs.existsSync(subFile)) {
    const files = fs.readdirSync(tmpDir).filter(f => f.startsWith(`tldw_${videoId}`) && f.endsWith(".srv1"));
    if (files.length === 0) {
      throw new Error("No captions file generated by yt-dlp");
    }
  }

  const xml = fs.readFileSync(subFile, "utf-8");
  try { fs.unlinkSync(subFile); } catch { /* ignore */ }

  const segments = parseTranscriptXml(xml);

  if (segments.length === 0) {
    throw new Error("yt-dlp transcript was empty");
  }

  return segments;
}

export async function fetchTranscript(videoId: string): Promise<TranscriptSegment[]> {
  // Try Innertube API first (works on Vercel)
  try {
    const segments = await fetchTranscriptViaInnertube(videoId);
    if (segments.length > 0) return segments;
  } catch {
    // Fall through to yt-dlp
  }

  // Fallback to yt-dlp (local dev)
  try {
    return await fetchTranscriptViaDlp(videoId);
  } catch {
    throw new Error(
      "Could not fetch transcript. This video may not have captions available."
    );
  }
}

export function cleanTranscript(segments: TranscriptSegment[]): string {
  let text = segments.map((s) => s.text).join(" ");
  for (const pattern of NOISE_PATTERNS) {
    text = text.replace(pattern, "");
  }
  return text.replace(/\s+/g, " ").trim();
}

export function formatTimestamped(segments: TranscriptSegment[]): string {
  return segments
    .map((s) => {
      const totalSec = Math.floor(s.offset);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const sec = totalSec % 60;
      const stamp =
        h > 0
          ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
          : `${m}:${String(sec).padStart(2, "0")}`;
      let cleaned = s.text;
      for (const pattern of NOISE_PATTERNS) {
        cleaned = cleaned.replace(pattern, "");
      }
      return `[${stamp}] ${cleaned.trim()}`;
    })
    .filter((line) => line.replace(/\[\d+:?\d*:?\d*\]\s*/, "").length > 0)
    .join("\n");
}

export function deriveDuration(segments: TranscriptSegment[]): string {
  if (segments.length === 0) return "Unknown";
  const last = segments[segments.length - 1];
  const totalSec = Math.ceil(last.offset + last.duration);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}
