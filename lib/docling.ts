import { execSync } from "child_process";
import path from "path";
import fs from "fs";

const PYTHON = path.join(process.cwd(), ".venv", "bin", "python3");
const SCRIPT = path.join(process.cwd(), "scripts", "parse_paper.py");
const FIGURES_ROOT = path.join(process.cwd(), "data", "figures");

interface DoclingSection {
  heading: string;
  text: string;
  page_num: number;
}

interface DoclingFigure {
  page: number;
  filename: string;
  ext: string;
}

export interface DoclingResult {
  title: string;
  authors: string;
  year: number;
  sections: DoclingSection[];
  tables: string[];
  figures: (string | DoclingFigure)[];
  code_blocks: string[];
  references: string;
}

export function parsePdf(filePath: string, paperId?: string): DoclingResult {
  const figuresDir = paperId ? path.join(FIGURES_ROOT, paperId) : "";
  if (figuresDir) {
    fs.mkdirSync(figuresDir, { recursive: true });
  }

  const stdout = execSync(`"${PYTHON}" "${SCRIPT}" "${filePath}" "${figuresDir}"`, {
    encoding: "utf-8",
    timeout: 60000,
    maxBuffer: 50 * 1024 * 1024,
  });

  return JSON.parse(stdout);
}
