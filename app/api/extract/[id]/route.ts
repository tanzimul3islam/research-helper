import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { getOpenAI } from "@/lib/openai";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const paper = db.prepare("SELECT parsed_json, extracted_json FROM papers WHERE id = ?").get(id) as {
    parsed_json: string;
    extracted_json: string | null;
  } | undefined;
  if (!paper?.parsed_json) {
    return NextResponse.json({ error: "Paper not found" }, { status: 404 });
  }

  if (paper.extracted_json) {
    return NextResponse.json(JSON.parse(paper.extracted_json));
  }

  const doc = JSON.parse(paper.parsed_json);
  const text = (doc.sections || []).map((s: { heading: string; text: string }) => s.text).join("\n\n").slice(0, 15000);

  if (text.length < 100) {
    return NextResponse.json({ error: "Not enough content" }, { status: 400 });
  }

  const openai = getOpenAI();
  const res = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{
      role: "user",
      content: `Analyze this academic paper and return ONLY valid JSON (no markdown, no code fences) with these exact keys:

{
  "summary": "2-3 sentence summary of the paper",
  "problem": "What problem does this paper solve?",
  "solution": "How do they solve it? What method/approach?",
  "findings": "What are the key results and findings?",
  "limitations": "What limitations exist? What couldn't they do? What future work is suggested?"
}

Paper:
${text}`,
    }],
    temperature: 0.1,
    max_tokens: 1024,
  });

  const content = res.choices[0]?.message?.content || "{}";
  let extracted: Record<string, unknown>;
  try {
    extracted = JSON.parse(content.replace(/```json|```/g, "").trim());
  } catch {
    extracted = { summary: "", problem: "", solution: "", findings: "", limitations: "" };
  }

  db.prepare("UPDATE papers SET extracted_json = ? WHERE id = ?").run(JSON.stringify(extracted), id);
  return NextResponse.json(extracted);
}
