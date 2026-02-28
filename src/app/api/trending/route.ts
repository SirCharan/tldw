import { NextResponse } from "next/server";
import { getTrending } from "@/lib/db";

export async function GET() {
  try {
    const trending = await getTrending(10);
    const items = trending.map((row) => ({
      videoId: row.video_id,
      videoUrl: row.video_url,
      title: row.video_title,
      channel: row.channel,
      thumbnailUrl: row.thumbnail_url,
      durationStr: row.duration_str,
      shortSummary: row.short_summary,
      detailedSummary: row.detailed_summary,
      keyTakeaways: row.key_takeaways,
      transcript: row.transcript,
      requestCount: row.request_count,
    }));
    return NextResponse.json({ trending: items });
  } catch {
    return NextResponse.json({ trending: [] });
  }
}
