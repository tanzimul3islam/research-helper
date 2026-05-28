import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import db from "@/lib/db";
import { uid } from "@/lib/id";
import { parsePdf } from "@/lib/docling";
import { embed } from "@/lib/openai";
import { chunkSections } from "@/lib/chunk";
import type { DoclingResult } from "@/lib/docling";

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const arxivId = formData.get("arxiv_id") as string | null;

    if (!file && !arxivId) {
      return NextResponse.json({ error: "Provide a file or arxiv_id" }, { status: 400 });
    }

    let pdfPath: string;
    let sourceName: string;
    const paperId = uid();

    if (file) {
      const ext = file.name.endsWith(".pdf") ? ".pdf" : ".pdf";
      const fileName = `${paperId}${ext}`;
      pdfPath = path.join(UPLOADS_DIR, fileName);
      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(pdfPath, buffer);
      sourceName = file.name.replace(/\.pdf$/i, "");
    } else {
      // Download from arxiv
      const url = `https://arxiv.org/pdf/${arxivId}.pdf`;
      const res = await fetch(url);
      if (!res.ok) return NextResponse.json({ error: "ArXiv PDF not found" }, { status: 404 });
      pdfPath = path.join(UPLOADS_DIR, `${paperId}.pdf`);
      const buffer = Buffer.from(await res.arrayBuffer());
      fs.writeFileSync(pdfPath, buffer);
      // Fetch metadata
      const metaUrl = `https://export.arxiv.org/api/query?id_list=${arxivId}`;
      try {
        const metaRes = await fetch(metaUrl);
        if (metaRes.ok) {
          const xml = await metaRes.text();
          const titleMatch = xml.match(/<title>([\s\S]*?)<\/title>/);
          if (titleMatch) sourceName = titleMatch[1].trim();
          else sourceName = `ArXiv ${arxivId}`;
        } else {
          sourceName = `ArXiv ${arxivId}`;
        }
      } catch {
        sourceName = `ArXiv ${arxivId}`;
      }
    }

    // Insert paper placeholder
    db.prepare(
      "INSERT INTO papers (id, title, file_path, status) VALUES (?, ?, ?, 'processing')"
    ).run(paperId, sourceName, pdfPath);

    // Parse via Python + pymupdf
    let result: DoclingResult;
    try {
      result = parsePdf(pdfPath, paperId);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      db.prepare("UPDATE papers SET status = ? WHERE id = ?").run("error", paperId);
      return NextResponse.json({ error: `Parse failed: ${msg}` }, { status: 500 });
    }

    const title = result.title || sourceName;
    const authors = result.authors || "";

    // Update paper metadata
    db.prepare(
      "UPDATE papers SET title = ?, authors = ?, year = ?, status = ?, parsed_json = ? WHERE id = ?"
    ).run(
      title,
      authors,
      result.year || null,
      "ready",
      JSON.stringify(result),
      paperId
    );

    // Chunk and embed
    const chunks = chunkSections(result.sections);
    processChunks(paperId, chunks);

    return NextResponse.json({ id: paperId, title, status: "ready" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

async function processChunks(paperId: string, chunks: { content: string; heading: string | null; page_num: number | null }[]) {
  for (const chunk of chunks) {
    const chunkId = uid();
    db.prepare(
      "INSERT INTO chunks (id, paper_id, content, heading, page_num) VALUES (?, ?, ?, ?, ?)"
    ).run(chunkId, paperId, chunk.content, chunk.heading, chunk.page_num);

    try {
      const embedding = await embed(chunk.content);
      const buf = Buffer.from(new Float32Array(embedding).buffer);
      db.prepare("UPDATE chunks SET embedding = ? WHERE id = ?").run(buf, chunkId);
    } catch {
      // Embedding failed for this chunk - skip
    }
  }
}
