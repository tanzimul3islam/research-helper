import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
  if (!session) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(session);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { messages, name } = await req.json() as { messages?: string; name?: string };

  if (messages !== undefined) {
    db.prepare("UPDATE sessions SET messages = ?, updated_at = datetime('now') WHERE id = ?").run(messages, id);
  }
  if (name !== undefined) {
    db.prepare("UPDATE sessions SET name = ? WHERE id = ?").run(name, id);
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
  return NextResponse.json({ ok: true });
}
