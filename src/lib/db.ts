import { neon } from "@neondatabase/serverless";

function getSQL() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL not set");
  return neon(url);
}

export async function initDB() {
  const sql = getSQL();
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
}

export interface DBSummary {
  id: number;
  video_id: string;
  video_url: string;
  video_title: string;
  channel: string;
  thumbnail_url: string;
  duration_str: string;
  short_summary: string;
  detailed_summary: string;
  key_takeaways: Array<{ title: string; text: string }>;
  transcript: string;
  provider: string;
  video_type: string;
  request_count: number;
}

export async function getCachedSummary(videoId: string): Promise<DBSummary | null> {
  const sql = getSQL();
  await initDB();
  const rows = await sql`SELECT * FROM summaries WHERE video_id = ${videoId} LIMIT 1`;
  if (rows.length === 0) return null;
  // Increment request count
  await sql`UPDATE summaries SET request_count = request_count + 1, updated_at = NOW() WHERE video_id = ${videoId}`;
  return rows[0] as unknown as DBSummary;
}

export async function saveSummary(data: {
  videoId: string;
  videoUrl: string;
  videoTitle: string;
  channel: string;
  thumbnailUrl: string;
  durationStr: string;
  shortSummary: string;
  detailedSummary: string;
  keyTakeaways: Array<{ title: string; text: string }>;
  transcript: string;
  provider: string;
  videoType: string;
}) {
  const sql = getSQL();
  await initDB();
  await sql`
    INSERT INTO summaries (video_id, video_url, video_title, channel, thumbnail_url, duration_str, short_summary, detailed_summary, key_takeaways, transcript, provider, video_type)
    VALUES (${data.videoId}, ${data.videoUrl}, ${data.videoTitle}, ${data.channel}, ${data.thumbnailUrl}, ${data.durationStr}, ${data.shortSummary}, ${data.detailedSummary}, ${JSON.stringify(data.keyTakeaways)}, ${data.transcript}, ${data.provider}, ${data.videoType})
    ON CONFLICT (video_id) DO UPDATE SET
      request_count = summaries.request_count + 1,
      updated_at = NOW()
  `;
}

export async function getTrending(limit: number = 10): Promise<DBSummary[]> {
  const sql = getSQL();
  await initDB();
  const rows = await sql`
    SELECT * FROM summaries
    ORDER BY request_count DESC, created_at DESC
    LIMIT ${limit}
  `;
  return rows as unknown as DBSummary[];
}
