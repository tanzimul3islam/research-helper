import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";

const FIGURES_ROOT = path.join(process.cwd(), "data", "figures");

const MIME_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  tiff: "image/tiff",
  bmp: "image/bmp",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await params;
  if (segments.length < 2) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const [paperId, ...rest] = segments;
  const filename = rest.join("/");
  const filePath = path.join(FIGURES_ROOT, paperId, filename);

  if (!filePath.startsWith(FIGURES_ROOT)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ext = path.extname(filename).slice(1).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  const buffer = fs.readFileSync(filePath);

  return new NextResponse(buffer, {
    headers: { "Content-Type": mime, "Cache-Control": "public, max-age=86400" },
  });
}
