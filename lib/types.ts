export interface Paper {
  id: string;
  title: string | null;
  authors: string | null;
  year: number | null;
  doi: string | null;
  arxiv_id: string | null;
  tags: string;
  file_path: string | null;
  parsed_json: string | null;
  status: string;
  created_at: string;
}

export interface Chunk {
  id: string;
  paper_id: string;
  content: string;
  heading: string | null;
  page_num: number | null;
  embedding: Buffer | null;
}

export interface Note {
  id: string;
  paper_id: string;
  section_heading: string | null;
  content: string;
  tags: string;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface Query {
  id: string;
  paper_id: string | null;
  project_id: string | null;
  question: string;
  answer: string;
  context: string | null;
  created_at: string;
}

export interface DoclingSection {
  heading: string;
  text: string;
  page_num: number;
}

export interface DoclingOutput {
  title: string;
  authors: string;
  year: number;
  sections: DoclingSection[];
  tables: string[];
  figures: string[];
  code_blocks: string[];
  references: string;
}
