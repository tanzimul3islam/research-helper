"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChatPanel } from "@/components/chat-panel";
import { NoteEditor } from "@/components/note-editor";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Trash2, FileText, MessageSquare, StickyNote, Book } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import dynamic from "next/dynamic";

const PdfViewer = dynamic(() => import("@/components/pdf-viewer"), { ssr: false });
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  status: string;
  file_path: string | null;
  parsed_json: string;
  created_at: string;
}

interface DoclingResult {
  title: string;
  authors: string;
  year: number;
  sections: { heading: string; text: string; page_num: number }[];
  tables: string[];
  figures: string[];
  code_blocks: string[];
  references: string;
}

interface Extracted {
  summary: string;
  problem: string;
  solution: string;
  findings: string;
  limitations: string;
}

export default function PaperPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [paper, setPaper] = useState<Paper | null>(null);
  const [doc, setDoc] = useState<DoclingResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"overview" | "qa" | "notes" | "pdf">("overview");
  const [extracted, setExtracted] = useState<Extracted | null>(null);
  const [extLoading, setExtLoading] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/papers/${id}`);
    if (!res.ok) { router.push("/"); return; }
    const p = await res.json();
    setPaper(p);
    if (p.parsed_json) {
      try { setDoc(JSON.parse(p.parsed_json)); } catch {}
    }
    setLoading(false);
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  const loadExtracted = useCallback(async () => {
    if (extracted || extLoading || !paper?.parsed_json) return;
    setExtLoading(true);
    try {
      const res = await fetch(`/api/extract/${id}`);
      if (res.ok) setExtracted(await res.json());
    } catch {} finally {
      setExtLoading(false);
    }
  }, [id, paper, extracted, extLoading]);

  useEffect(() => {
    if (tab === "overview" && !extracted && !extLoading && paper?.parsed_json) {
      loadExtracted();
    }
  }, [tab, extracted, extLoading, paper, loadExtracted]);

  async function deletePaper() {
    if (!confirm("Delete this paper and all its data?")) return;
    await fetch(`/api/papers/${id}`, { method: "DELETE" });
    router.push("/");
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-nord-accent" />
      </div>
    );
  }

  if (!paper) return null;

  const tabs = [
    { key: "overview" as const, label: "Overview", icon: FileText },
    { key: "pdf" as const, label: "PDF", icon: Book },
    { key: "qa" as const, label: "Q&A", icon: MessageSquare },
    { key: "notes" as const, label: "Notes", icon: StickyNote },
  ];

  const extractBlocks = extracted
    ? [
        { label: "Summary", key: "summary" as const },
        { label: "Problem", key: "problem" as const },
        { label: "Solution", key: "solution" as const },
        { label: "Findings", key: "findings" as const },
        { label: "Limitations", key: "limitations" as const },
      ].filter((b) => extracted[b.key]?.trim())
    : [];

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-nord-400 bg-nord-500/90 backdrop-blur-sm shrink-0">
        <div className="max-w-6xl mx-auto px-3 py-3">
          <div className="flex items-center gap-3 mb-1">
            <button onClick={() => router.push("/")} className="text-nord-300 hover:text-nord-100">
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-base font-semibold text-nord-50 flex-1 truncate leading-snug">
              {paper.title || "Untitled"}
            </h1>
            <Button size="sm" variant="ghost" onClick={deletePaper}>
              <Trash2 size={14} />
            </Button>
          </div>
          <div className="flex items-center gap-2 text-xs text-nord-300 ml-7 flex-wrap">
            {paper.authors && <span className="truncate max-w-[320px]">{paper.authors}</span>}
            {paper.authors && paper.year && <span className="text-nord-400">·</span>}
            {paper.year && <span>{paper.year}</span>}
            <span className="ml-auto">
              <Badge variant={paper.status === "ready" ? "green" : paper.status === "error" ? "red" : "yellow"}>
                {paper.status}
              </Badge>
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-nord-400 bg-nord-500/50 shrink-0">
        <div className="max-w-6xl mx-auto px-3 flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === t.key
                  ? "border-nord-accent text-nord-accent"
                  : "border-transparent text-nord-300 hover:text-nord-100"
              }`}
            >
              <t.icon size={15} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {tab === "overview" && doc && (
          <div className="flex-1 overflow-y-auto min-h-0 overview-scroll">
            <div className="max-w-6xl mx-auto px-3 pb-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5 pt-4">
              {/* Extracted insight blocks */}
              {extLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                  <Skeleton className="h-16 w-full rounded-xl" />
                </div>
              ) : extractBlocks.length > 0 && extracted ? (
                extractBlocks.map((block) => (
                  <div key={block.key} className="border border-nord-400 rounded-xl p-4 hover:border-nord-accent/40 transition-colors">
                    <p className="text-xs font-semibold text-nord-accent mb-1.5 uppercase tracking-wider">
                      {block.label}
                    </p>
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a({ href, children, ...props }) {
                            return <a href={href} className="text-nord-accent underline underline-offset-2 decoration-nord-accent/40 hover:decoration-nord-accent transition-all" target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
                          },
                        }}
                      >
                        {extracted[block.key]}
                      </ReactMarkdown>
                    </div>
                  </div>
                ))
              ) : null}
            </motion.div>
            </div>
          </div>
        )}

        {tab === "overview" && !doc && (
          <div className="flex-1 flex items-center justify-center text-nord-300">
            <p>No parsed content available</p>
          </div>
        )}

        {tab === "qa" && (
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex-1 max-w-6xl mx-auto px-3 w-full flex flex-col min-h-0">
              <ChatPanel paperIds={[id]} />
            </div>
          </div>
        )}

        {tab === "notes" && (
          <div className="flex-1 overflow-y-auto min-h-0 overview-scroll">
            <div className="max-w-6xl mx-auto px-3 pb-4">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-4xl pt-4">
                <NoteEditor paperId={id} />
              </motion.div>
            </div>
          </div>
        )}

        {tab === "pdf" && (
          <div className="flex-1 flex flex-col min-h-0">
            {paper.file_path ? (
              <PdfViewer url={`/api/papers/${id}/pdf`} />
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-center h-32 text-nord-300 pt-4">
                <p>No PDF file available for this paper</p>
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
