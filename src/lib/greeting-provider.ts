import "server-only";
import { occasionName, personalize, type GreetingInput } from "@/lib/greeting-generation";

type Provider = "openai" | "gemini";

export function preferredProvider(): Provider | "template" {
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.GEMINI_API_KEY) return "gemini";
  return "template";
}

const language = { uz: "Uzbek, Latin script", ru: "Russian", en: "English" };

async function openAIGreeting(prompt: string, key: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      max_completion_tokens: 250,
    }),
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) return null;
  const data = await response.json();
  return data.choices?.[0]?.message?.content;
}

async function geminiGreeting(prompt: string, key: string) {
  const model = encodeURIComponent(process.env.GEMINI_MODEL || "gemini-3.1-flash-lite");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 350 },
    }),
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const parts: Array<{ text?: string; thought?: boolean }> = data.candidates?.[0]?.content?.parts ?? [];
  return parts.filter((part) => !part.thought).map((part) => part.text || "").join("");
}

export async function providerGreeting(input: GreetingInput) {
  const occasion = occasionName(input.occasion);
  const prompt = `Write a ${input.tone} ${occasion} greeting in ${language[input.locale]} for a personal greeting card. Use at most 180 characters and 2 complete short sentences. Output only the greeting, without a quoted wrapper, any recipient name, hashtags, emojis, or Markdown.`;

  const providers = [
    { source: "openai" as const, key: process.env.OPENAI_API_KEY, generate: openAIGreeting },
    { source: "gemini" as const, key: process.env.GEMINI_API_KEY, generate: geminiGreeting },
  ];

  for (const { source, key, generate } of providers) {
    if (!key) continue;
    try {
      const result: unknown = await generate(prompt, key);
      if (typeof result === "string" && result.trim().length > 0 && result.trim().length <= 350) {
        return { text: personalize(result.trim(), input), source };
      }
    } catch {
      // A network or provider failure should leave a usable local greeting.
    }
  }
  return null;
}
