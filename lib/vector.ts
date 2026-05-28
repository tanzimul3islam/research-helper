import db from "./db";

function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function embedToFloat32(buffer: Buffer): number[] {
  return Array.from(new Float32Array(buffer.buffer, buffer.byteOffset, buffer.byteLength / 4));
}

function float32ToBuffer(arr: number[]): Buffer {
  return Buffer.from(new Float32Array(arr).buffer);
}

export function storeEmbedding(chunkId: string, embedding: number[]) {
  const buf = float32ToBuffer(embedding);
  db.prepare("UPDATE chunks SET embedding = ? WHERE id = ?").run(buf, chunkId);
}

export function searchSimilar(
  queryEmbedding: number[],
  paperIds: string[],
  topK = 5
): { chunkId: string; content: string; heading: string | null; pageNum: number | null; score: number }[] {
  if (paperIds.length === 0) return [];

  const placeholders = paperIds.map(() => "?").join(",");
  const rows = db
    .prepare(
      `SELECT id, content, heading, page_num, embedding FROM chunks WHERE paper_id IN (${placeholders}) AND embedding IS NOT NULL`
    )
    .all(...paperIds) as { id: string; content: string; heading: string | null; page_num: number | null; embedding: Buffer }[];

  const scored = rows
    .map((row) => ({
      chunkId: row.id,
      content: row.content,
      heading: row.heading,
      pageNum: row.page_num,
      score: cosineSimilarity(queryEmbedding, embedToFloat32(row.embedding)),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);

  return scored;
}
