import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { uid } from "@/lib/id";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const paperId = searchParams.get("paper_id");
  if (!paperId) return NextResponse.json({ error: "paper_id required" }, { status: 400 });
  const notes = db.prepare("SELECT * FROM notes WHERE paper_id = ? ORDER BY created_at DESC").all(paperId);
  return NextResponse.json(notes);
}

export async function POST(req: NextRequest) {
  const { paperId, sectionHeading, content, tags } = await req.json() as {
    paperId: string;
    sectionHeading?: string;
    content: string;
    tags?: string[];
  };
  if (!paperId || !content) {
    return NextResponse.json({ error: "paperId and content required" }, { status: 400 });
  }
  const id = uid();
  db.prepare(
    "INSERT INTO notes (id, paper_id, section_heading, content, tags) VALUES (?, ?, ?, ?, ?)"
  ).run(id, paperId, sectionHeading || null, content, JSON.stringify(tags || []));
  return NextResponse.json({ id });
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  db.prepare("DELETE FROM notes WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
