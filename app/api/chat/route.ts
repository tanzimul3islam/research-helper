import { NextRequest } from "next/server";
import { embed, getOpenAI } from "@/lib/openai";
import { searchSimilar } from "@/lib/vector";
import db from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { paperIds, question, projectId } = await req.json() as {
      paperIds?: string[];
      question: string;
      projectId?: string;
    };

    if (!question) {
      return new Response(JSON.stringify({ error: "Question is required" }), { status: 400 });
    }

    const ids = paperIds || (projectId ? [projectId] : []);
    if (ids.length === 0) {
      return new Response(JSON.stringify({ error: "No papers selected" }), { status: 400 });
    }

    const queryEmbedding = await embed(question);
    const results = searchSimilar(queryEmbedding, ids, 5);

    if (results.length === 0) {
      return new Response(
        JSON.stringify({ error: "No relevant content found" }),
        { status: 404 }
      );
    }

    const context = results
      .map((r) => {
        const heading = r.heading ? `[Section: ${r.heading}]\n` : "";
        return `${heading}${r.content}`;
      })
      .join("\n\n---\n\n");

    // Build figure info from parsed_json for relevant papers
    let figureContext = "";
    for (const pid of ids.slice(0, 5)) {
      const row = db.prepare("SELECT parsed_json FROM papers WHERE id = ?").get(pid) as { parsed_json: string } | undefined;
      if (row?.parsed_json) {
        try {
          const parsed = JSON.parse(row.parsed_json);
          const figs = parsed.figures || [];
          if (figs.length > 0) {
            const pages = [...new Set(figs.map((f: unknown) => typeof f === "object" && f !== null ? (f as { page: number }).page : -1).filter((p: number) => p > 0))];
            if (pages.length > 0) {
              figureContext += `\nPaper has figures on pages: ${pages.join(", ")}.`;
            }
          }
        } catch {}
      }
    }

    const prompt = `You are a research assistant helping analyze academic papers.
Answer the question based ONLY on the provided context.
Cite specific sections and chunks where relevant.
If the context doesn't contain enough information, say so.
When referencing figures or diagrams, mention the page number where they appear.${figureContext}

Context:
${context}

Question: ${question}

Answer concisely and accurately:`;

    const openai = getOpenAI();
    const stream = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      stream: true,
      temperature: 0.3,
      max_tokens: 1024,
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content || "";
            if (text) {
              controller.enqueue(encoder.encode(text));
            }
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Context-Chunks": JSON.stringify(results.length),
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: msg }), { status: 500 });
  }
}
