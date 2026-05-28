import { NextResponse } from "next/server";
import db from "@/lib/db";

export async function GET() {
  const papers = db.prepare("SELECT * FROM papers ORDER BY created_at DESC").all();
  return NextResponse.json(papers);
}
