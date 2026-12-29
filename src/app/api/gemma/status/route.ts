import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  const host = process.env.OLLAMA_HOST ?? "http://localhost:11434";
  const defaultModel = process.env.GEMMA_MODEL ?? "gemma3:4b";
  try {
    const r = await fetch(`${host}/api/tags`, { signal: AbortSignal.timeout(1500) });
    if (!r.ok) throw new Error("non-200");
    const json = (await r.json()) as { models?: Array<{ name: string }> };
    const names = (json.models ?? []).map((m) => m.name);
    const gemmaReady = names.some((n) => n.toLowerCase().includes("gemma"));
    return NextResponse.json({
      ollama: true,
      models: names,
      defaultModel,
      gemmaReady,
    });
  } catch {
    return NextResponse.json({
      ollama: false,
      models: [],
      defaultModel,
      gemmaReady: false,
    });
  }
}
