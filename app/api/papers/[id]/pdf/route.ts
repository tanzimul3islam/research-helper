import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import fs from "fs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const paper = db.prepare("SELECT file_path FROM papers WHERE id = ?").get(id) as { file_path: string } | undefined;
  if (!paper?.file_path) {
    return NextResponse.json({ error: "PDF not found" }, { status: 404 });
  }
  if (!fs.existsSync(paper.file_path)) {
    return NextResponse.json({ error: "PDF file missing" }, { status: 404 });
  }
  const buffer = fs.readFileSync(paper.file_path);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="paper.pdf"`,
      "Content-Length": String(buffer.length),
    },
  });
}
