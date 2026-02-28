import Groq from "groq-sdk";
import { GoogleGenerativeAI } from "@google/generative-ai";

const CHARS_PER_TOKEN = 4;

const MODEL_CONTEXT_LIMITS: Record<string, number> = {
  "llama-3.3-70b-versatile": 120000,
  "mixtral-8x7b-32768": 28000,
  "gemini-2.0-flash": 900000,
  "gemini-1.5-pro": 900000,
};

export interface SummaryResult {
  shortSummary: string;
  detailedSummary: string;
  keyTakeaways: Array<{ title: string; text: string }>;
}

function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

function chunkText(text: string, maxTokens: number): string[] {
  const maxChars = maxTokens * CHARS_PER_TOKEN;
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if ((current + " " + sentence).length > maxChars && current.length > 0) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? current + " " + sentence : sentence;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text];
}

async function callGroq(
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  model: string = "llama-3.3-70b-versatile",
  temperature: number = 0.3
): Promise<string> {
  const client = new Groq({ apiKey });
  const response = await client.chat.completions.create({
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    model,
    temperature,
    max_tokens: 4096,
  });
  return response.choices[0]?.message?.content || "";
}

async function callGemini(
  systemPrompt: string,
  userMessage: string,
  apiKey: string,
  model: string = "gemini-2.0-flash",
  temperature: number = 0.3
): Promise<string> {
  const genAI = new GoogleGenerativeAI(apiKey);
  const genModel = genAI.getGenerativeModel({
    model,
    systemInstruction: systemPrompt,
  });
  const result = await genModel.generateContent({
    contents: [{ role: "user", parts: [{ text: userMessage }] }],
    generationConfig: { temperature, maxOutputTokens: 4096 },
  });
  return result.response.text();
}

type LLMCaller = (systemPrompt: string, userMessage: string) => Promise<string>;

function getLLMCaller(
  provider: string,
  apiKey: string,
  model: string,
  temperature: number
): LLMCaller {
  if (provider === "groq") {
    return (sys, usr) => callGroq(sys, usr, apiKey, model, temperature);
  }
  return (sys, usr) => callGemini(sys, usr, apiKey, model, temperature);
}

function parseJSON(text: string): SummaryResult {
  // Strip markdown fences if present
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  }
  const parsed = JSON.parse(cleaned);
  return {
    shortSummary: parsed.shortSummary || "",
    detailedSummary: parsed.detailedSummary || "",
    keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : [],
  };
}

export async function summarize(
  transcript: string,
  systemPrompt: string,
  userMessage: string,
  provider: string,
  model: string,
  temperature: number = 0.3
): Promise<SummaryResult> {
  const apiKey =
    provider === "groq"
      ? process.env.GROQ_API_KEY || ""
      : process.env.GEMINI_API_KEY || "";

  if (!apiKey) {
    throw new Error(`Missing API key for ${provider}. Set ${provider === "groq" ? "GROQ_API_KEY" : "GEMINI_API_KEY"} in environment variables.`);
  }

  const caller = getLLMCaller(provider, apiKey, model, temperature);
  const contextLimit = MODEL_CONTEXT_LIMITS[model] || 28000;
  const totalTokens = estimateTokens(systemPrompt + userMessage);

  if (totalTokens < contextLimit) {
    const raw = await caller(systemPrompt, userMessage);
    return parseJSON(raw);
  }

  // Map-reduce for long transcripts
  const promptOverhead = estimateTokens(systemPrompt) + 2000;
  const maxChunkTokens = contextLimit - promptOverhead;
  const chunks = chunkText(transcript, maxChunkTokens);

  const mapPrompt =
    "Summarize this portion of a video transcript. Preserve key details, quotes, and timestamps. Output concise bullet points.";

  const chunkSummaries = await Promise.all(
    chunks.map((chunk) => caller(mapPrompt, chunk))
  );

  const combined = chunkSummaries.join("\n\n---\n\n");
  const reduceMessage = `The following are summaries of different parts of a video transcript. Synthesize them into a final comprehensive summary.\n\n${combined}`;
  const raw = await caller(systemPrompt, reduceMessage);
  return parseJSON(raw);
}
