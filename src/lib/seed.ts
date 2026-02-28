import { neon } from "@neondatabase/serverless";
import Groq from "groq-sdk";
import { execSync } from "child_process";
import * as os from "os";
import * as fs from "fs";
import * as path from "path";

// Load env from .env.local
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const SEED_VIDEOS = [
  { url: "https://www.youtube.com/watch?v=1-TZqOsVCNM", type: "Podcast" },   // Naval - How to Get Rich
  { url: "https://www.youtube.com/watch?v=HiYo14wylQw", type: "Podcast" },   // Naval - Happiness
  { url: "https://www.youtube.com/watch?v=3qHkcs3kG44", type: "Podcast" },   // Joe Rogan - popular clip
  { url: "https://www.youtube.com/watch?v=5tSTk1083VY", type: "General" },   // Joe Rogan - David Goggins
  { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", type: "General" },   // Rick Astley - Never Gonna Give You Up
];

interface TranscriptSegment {
  text: string;
  duration: number;
  offset: number;
}

function extractVideoId(url: string): string {
  const match = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : "";
}

async function fetchMetadata(videoId: string) {
  const res = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
  if (!res.ok) throw new Error(`oEmbed failed for ${videoId}`);
  const data = await res.json();
  return {
    title: data.title || "Unknown",
    channel: data.author_name || "Unknown",
    thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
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

function fetchTranscriptViaDlp(videoId: string): TranscriptSegment[] {
  const tmpDir = os.tmpdir();
  const outPath = path.join(tmpDir, `tldw_seed_${videoId}_${Date.now()}`);

  try {
    execSync(
      `yt-dlp --write-auto-sub --sub-lang en --skip-download --sub-format srv1 -o "${outPath}" "https://www.youtube.com/watch?v=${videoId}" 2>/dev/null`,
      { timeout: 60000 }
    );
  } catch {
    throw new Error(`yt-dlp failed for ${videoId}`);
  }

  const subFile = `${outPath}.en.srv1`;
  if (!fs.existsSync(subFile)) {
    const files = fs.readdirSync(tmpDir).filter(f => f.startsWith(`tldw_seed_${videoId}`) && f.endsWith(".srv1"));
    if (files.length === 0) {
      throw new Error(`No captions found for ${videoId}`);
    }
  }

  const xml = fs.readFileSync(subFile, "utf-8");
  try { fs.unlinkSync(subFile); } catch { /* ignore */ }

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

  if (segments.length === 0) {
    throw new Error(`Transcript was empty for ${videoId}`);
  }

  return segments;
}

const NOISE = [/\[Music\]/gi, /\[Applause\]/gi, /\[Laughter\]/gi, /\[MUSIC\]/g, /\[Inaudible\]/gi];

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  const groqKey = process.env.GROQ_API_KEY;
  if (!dbUrl || !groqKey) {
    console.error("Missing DATABASE_URL or GROQ_API_KEY");
    process.exit(1);
  }

  const sql = neon(dbUrl);
  const groq = new Groq({ apiKey: groqKey });

  const systemPrompt = `You are an expert content analyst. Analyze the transcript and return ONLY valid JSON (no markdown fences):
{
  "shortSummary": "2-3 sentence TL;DR",
  "detailedSummary": "Full markdown summary with ## headings, 400-600 words",
  "keyTakeaways": [{"title": "Short title", "text": "1-2 sentence explanation"}, ...6-10 items]
}`;

  // Create table
  await sql`
    CREATE TABLE IF NOT EXISTS summaries (
      id SERIAL PRIMARY KEY,
      video_id TEXT UNIQUE NOT NULL,
      video_url TEXT NOT NULL,
      video_title TEXT,
      channel TEXT,
      thumbnail_url TEXT,
      duration_str TEXT,
      short_summary TEXT,
      detailed_summary TEXT,
      key_takeaways JSONB,
      transcript TEXT,
      provider TEXT,
      video_type TEXT,
      request_count INTEGER DEFAULT 1,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;

  console.log("Table created/verified.\n");

  for (const video of SEED_VIDEOS) {
    const videoId = extractVideoId(video.url);
    if (!videoId) { console.log(`Skipping invalid URL: ${video.url}`); continue; }

    const existing = await sql`SELECT id FROM summaries WHERE video_id = ${videoId}`;
    if (existing.length > 0) {
      console.log(`Already seeded: ${videoId}, skipping.`);
      continue;
    }

    console.log(`Processing ${videoId}...`);

    try {
      const meta = await fetchMetadata(videoId);
      console.log(`  Title: ${meta.title}`);

      console.log(`  Fetching transcript via yt-dlp...`);
      const segments = fetchTranscriptViaDlp(videoId);
      console.log(`  Got ${segments.length} segments`);

      let cleaned = segments.map(s => s.text).join(" ");
      for (const p of NOISE) cleaned = cleaned.replace(p, "");
      cleaned = cleaned.replace(/\s+/g, " ").trim();

      const lastSeg = segments[segments.length - 1];
      const totalSec = Math.ceil(lastSeg.offset + lastSeg.duration);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const duration = h > 0 ? `${h}:${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}` : `${m}:${String(s).padStart(2,"0")}`;

      console.log(`  Duration: ${duration}`);

      // Truncate transcript to fit Groq free tier (12k TPM)
      // ~6000 tokens for transcript = ~24000 chars, leaving room for system prompt + output
      const truncated = cleaned.slice(0, 24000);
      const userMessage = `Video: ${meta.title}\nChannel: ${meta.channel}\nDuration: ${duration}\n\n--- TRANSCRIPT (first portion) ---\n${truncated}\n--- END ---\n\nProvide the JSON summary based on the available content.`;

      console.log(`  Calling Groq (transcript: ${Math.ceil(truncated.length / 4)} est. tokens)...`);

      // Wait to ensure we don't exceed TPM
      console.log(`  Waiting 65s for rate limit...`);
      await sleep(65000);

      const response = await groq.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        model: "llama-3.3-70b-versatile",
        temperature: 0.3,
        max_tokens: 4096,
      });

      let raw = (response.choices[0]?.message?.content || "").trim();
      if (raw.startsWith("```")) raw = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
      const parsed = JSON.parse(raw);

      await sql`
        INSERT INTO summaries (video_id, video_url, video_title, channel, thumbnail_url, duration_str, short_summary, detailed_summary, key_takeaways, transcript, provider, video_type, request_count)
        VALUES (${videoId}, ${video.url}, ${meta.title}, ${meta.channel}, ${meta.thumbnailUrl}, ${duration}, ${parsed.shortSummary}, ${parsed.detailedSummary}, ${JSON.stringify(parsed.keyTakeaways)}, ${cleaned.slice(0, 50000)}, ${"groq"}, ${video.type}, ${5})
      `;

      console.log(`  Seeded successfully!\n`);
    } catch (err) {
      console.error(`  Failed: ${err instanceof Error ? err.message : err}\n`);
    }
  }

  console.log("Seed complete!");
}

main();
