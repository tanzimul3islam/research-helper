import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { uid } from "@/lib/id";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const paperId = searchParams.get("paper_id");
  const projectId = searchParams.get("project_id");

  let rows: unknown[] = [];
  if (paperId) {
    rows = db.prepare("SELECT * FROM sessions WHERE paper_id = ? ORDER BY updated_at DESC").all(paperId);
  } else if (projectId) {
    rows = db.prepare("SELECT * FROM sessions WHERE project_id = ? ORDER BY updated_at DESC").all(projectId);
  } else {
    rows = [];
  }

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const { paperId, projectId } = await req.json() as { paperId?: string; projectId?: string };
  if (!paperId && !projectId) {
    return NextResponse.json({ error: "paperId or projectId required" }, { status: 400 });
  }

  const id = uid();
  const count = paperId
    ? (db.prepare("SELECT COUNT(*) as c FROM sessions WHERE paper_id = ?").get(paperId) as { c: number }).c
    : (db.prepare("SELECT COUNT(*) as c FROM sessions WHERE project_id = ?").get(projectId) as { c: number }).c;

  const name = `Chat ${count + 1}`;
  db.prepare(
    "INSERT INTO sessions (id, paper_id, project_id, name, messages) VALUES (?, ?, ?, ?, '[]')"
  ).run(id, paperId || null, projectId || null, name);

  return NextResponse.json({ id, name, messages: [] });
}
