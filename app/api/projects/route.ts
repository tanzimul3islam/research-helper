import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { uid } from "@/lib/id";

export async function GET() {
  const projects = db.prepare("SELECT * FROM projects ORDER BY created_at DESC").all();
  return NextResponse.json(projects);
}

export async function POST(req: NextRequest) {
  const { name, description } = await req.json() as { name: string; description?: string };
  if (!name) return NextResponse.json({ error: "name required" }, { status: 400 });
  const id = uid();
  db.prepare("INSERT INTO projects (id, name, description) VALUES (?, ?, ?)").run(id, name, description || "");
  return NextResponse.json({ id, name });
}
