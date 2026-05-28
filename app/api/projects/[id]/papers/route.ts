import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { paperId } = await req.json();
  if (!paperId) return NextResponse.json({ error: "paperId required" }, { status: 400 });

  try {
    db.prepare("INSERT INTO project_papers (project_id, paper_id) VALUES (?, ?)").run(id, paperId);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Already in project" }, { status: 409 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const paperId = searchParams.get("paper_id");
  if (!paperId) return NextResponse.json({ error: "paper_id required" }, { status: 400 });

  db.prepare("DELETE FROM project_papers WHERE project_id = ? AND paper_id = ?").run(id, paperId);
  return NextResponse.json({ ok: true });
}
