import type { DoclingSection } from "./types";

function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

interface Chunk {
  content: string;
  heading: string | null;
  page_num: number | null;
}

function makeContent(text: string, heading: string | null): string {
  return heading ? `## ${heading}\n\n${text}` : text;
}

export function chunkSections(sections: DoclingSection[]): Chunk[] {
  const result: Chunk[] = [];

  for (const section of sections) {
    const heading = section.heading;
    const pageNum = section.page_num;
    const text = section.text;
    const tokens = estimateTokens(text);

    if (tokens <= 600) {
      result.push({ content: makeContent(text, heading), heading, page_num: pageNum });
      continue;
    }

    const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [text];
    let current = "";
    let currentTokens = 0;

    for (const sentence of sentences) {
      const sentenceTokens = estimateTokens(sentence.trim());
      if (currentTokens + sentenceTokens > 500 && current.length > 0) {
        result.push({ content: makeContent(current.trim(), heading), heading, page_num: pageNum });
        current = sentence;
        currentTokens = sentenceTokens;
      } else {
        current += sentence;
        currentTokens += sentenceTokens;
      }
    }

    if (current.trim()) {
      result.push({ content: makeContent(current.trim(), heading), heading, page_num: pageNum });
    }
  }

  return result;
}
