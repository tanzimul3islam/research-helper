import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const papers = db.prepare(`
    SELECT p.* FROM papers p
    JOIN project_papers pp ON pp.paper_id = p.id
    WHERE pp.project_id = ?
    ORDER BY pp.added_at DESC
  `).all(id);

  return NextResponse.json({ ...project as object, papers });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { name, description } = await req.json();
  if (name !== undefined) db.prepare("UPDATE projects SET name = ? WHERE id = ?").run(name, id);
  if (description !== undefined) db.prepare("UPDATE projects SET description = ? WHERE id = ?").run(description, id);
  return NextResponse.json({ ok: true });
}
