import { NextRequest, NextResponse } from "next/server";
import {
  extractVideoId,
  fetchMetadata,
  fetchTranscript,
  cleanTranscript,
  formatTimestamped,
  deriveDuration,
} from "@/lib/youtube";
import { summarize } from "@/lib/llm";
import { buildSystemPrompt, buildUserMessage } from "@/lib/prompts";
import { getCachedSummary, saveSummary } from "@/lib/db";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { url, videoType = "General", provider = "gemini", maxLength = "standard" } = body;

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const videoId = extractVideoId(url);
    if (!videoId) {
      return NextResponse.json(
        { error: "Invalid YouTube URL. Please check the link and try again." },
        { status: 400 }
      );
    }

    // Check cache first
    try {
      const cached = await getCachedSummary(videoId);
      if (cached) {
        return NextResponse.json({
          metadata: {
            title: cached.video_title,
            channel: cached.channel,
            thumbnailUrl: cached.thumbnail_url,
            durationStr: cached.duration_str,
            videoId: cached.video_id,
          },
          shortSummary: cached.short_summary,
          detailedSummary: cached.detailed_summary,
          keyTakeaways: cached.key_takeaways,
          transcript: cached.transcript,
          cached: true,
        });
      }
    } catch {
      // DB unavailable, continue without cache
    }

    // Fetch metadata and transcript in parallel
    const [metadata, segments] = await Promise.all([
      fetchMetadata(videoId),
      fetchTranscript(videoId),
    ]);

    const cleaned = cleanTranscript(segments);
    const timestamped = formatTimestamped(segments);
    const duration = deriveDuration(segments);
    metadata.durationStr = duration;

    if (!cleaned.trim()) {
      return NextResponse.json(
        { error: "Transcript is empty after cleaning. Cannot generate summary." },
        { status: 400 }
      );
    }

    // Build prompts
    const systemPrompt = buildSystemPrompt(videoType, maxLength);
    const userMessage = buildUserMessage(
      timestamped,
      metadata.title,
      metadata.channel,
      duration
    );

    // Determine model
    const model =
      provider === "groq" ? "llama-3.3-70b-versatile" : "gemini-2.0-flash";

    // Call LLM
    const result = await summarize(
      timestamped,
      systemPrompt,
      userMessage,
      provider,
      model
    );

    // Save to DB (non-blocking)
    saveSummary({
      videoId,
      videoUrl: url,
      videoTitle: metadata.title,
      channel: metadata.channel,
      thumbnailUrl: metadata.thumbnailUrl,
      durationStr: duration,
      shortSummary: result.shortSummary,
      detailedSummary: result.detailedSummary,
      keyTakeaways: result.keyTakeaways,
      transcript: cleaned,
      provider,
      videoType,
    }).catch(() => {});

    return NextResponse.json({
      metadata,
      shortSummary: result.shortSummary,
      detailedSummary: result.detailedSummary,
      keyTakeaways: result.keyTakeaways,
      transcript: timestamped,
      cached: false,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unexpected error occurred";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
