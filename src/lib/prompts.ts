const VIDEO_TYPE_SECTIONS: Record<string, { sectionTitle: string; instructions: string }> = {
  General: {
    sectionTitle: "Notable Moments",
    instructions:
      "List 3-5 notable or interesting moments from the video with brief descriptions of why they stand out.",
  },
  Podcast: {
    sectionTitle: "Discussion Topics & Guest Insights",
    instructions:
      "List each major discussion topic, summarize key quotes or insights from each speaker, and note the main takeaway from each topic.",
  },
  Educational: {
    sectionTitle: "Concepts Explained",
    instructions:
      "List each concept or topic taught, provide a concise explanation, and note any examples, analogies, or frameworks the instructor used.",
  },
  "How-To": {
    sectionTitle: "Step-by-Step Instructions",
    instructions:
      "Extract a clear numbered list of steps from the video. Include tools, materials, or prerequisites mentioned. Note any warnings, tips, or common mistakes.",
  },
};

const LENGTH_MAP: Record<string, string> = {
  brief: "approximately 200-300 words",
  standard: "approximately 400-600 words",
  detailed: "approximately 800-1000 words",
};

export function buildSystemPrompt(
  videoType: string,
  maxLength: string
): string {
  const typeConfig = VIDEO_TYPE_SECTIONS[videoType] || VIDEO_TYPE_SECTIONS.General;
  const lengthInstruction = LENGTH_MAP[maxLength] || LENGTH_MAP.standard;

  return `You are an expert content analyst and summarizer. Your task is to analyze a YouTube video transcript and produce a comprehensive, accurate summary.

CRITICAL RULES:
- Be accurate and faithful to the original content. Never hallucinate or add information not in the transcript.
- Preserve the speaker's intent and tone.
- Be concise but comprehensive.

You MUST respond with valid JSON only. No markdown code fences, no extra text. Just raw JSON matching this exact structure:

{
  "shortSummary": "A 2-3 sentence TL;DR that captures the essence of the video.",
  "detailedSummary": "A thorough markdown summary of ${lengthInstruction}. Use paragraphs and clear structure. Include a section titled '## ${typeConfig.sectionTitle}' where you ${typeConfig.instructions}",
  "keyTakeaways": [
    {"title": "Short bold title", "text": "1-2 sentence explanation of this takeaway"},
    ...6 to 10 items total
  ]
}

The detailedSummary should be well-structured markdown with ## headings. Start with a '## Summary' section, then '## ${typeConfig.sectionTitle}'.`;
}

export function buildUserMessage(
  transcript: string,
  title: string,
  channel: string,
  duration: string
): string {
  return `Video Title: ${title}
Channel: ${channel}
Duration: ${duration}

--- TRANSCRIPT ---
${transcript}
--- END TRANSCRIPT ---

Analyze this transcript and provide the structured JSON summary as instructed.`;
}
