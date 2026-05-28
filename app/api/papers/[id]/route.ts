import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import fs from "fs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const paper = db.prepare("SELECT * FROM papers WHERE id = ?").get(id);
  if (!paper) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(paper);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const paper = db.prepare("SELECT * FROM papers WHERE id = ?").get(id) as { file_path: string } | undefined;
  if (!paper) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Delete file
  if (paper.file_path && fs.existsSync(paper.file_path)) {
    fs.unlinkSync(paper.file_path);
  }

  // Cascade delete (foreign keys handle chunks, notes, project_papers)
  db.prepare("DELETE FROM papers WHERE id = ?").run(id);

  return NextResponse.json({ ok: true });
}
