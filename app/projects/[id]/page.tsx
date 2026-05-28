"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { ChatPanel } from "@/components/chat-panel";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, Plus, X, Trash2, FileText, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  status: string;
}

interface ProjectData {
  id: string;
  name: string;
  description: string;
  papers: Paper[];
  created_at: string;
}

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"papers" | "qa">("papers");
  const [addOpen, setAddOpen] = useState(false);
  const [allPapers, setAllPapers] = useState<Paper[]>([]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/projects/${id}`);
    if (!res.ok) { router.push("/"); return; }
    setProject(await res.json());
    setLoading(false);
  }, [id, router]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (addOpen) {
      fetch("/api/papers").then((r) => r.ok && r.json()).then(setAllPapers);
    }
  }, [addOpen]);

  async function addPaper(paperId: string) {
    await fetch(`/api/projects/${id}/papers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paperId }),
    });
    await load();
    setAddOpen(false);
  }

  async function removePaper(paperId: string) {
    await fetch(`/api/projects/${id}/papers?paper_id=${paperId}`, { method: "DELETE" });
    setProject((prev) => prev ? { ...prev, papers: prev.papers.filter((p) => p.id !== paperId) } : prev);
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-nord-accent" />
      </div>
    );
  }

  if (!project) return null;

  const tabs = [
    { key: "papers" as const, label: "Papers", icon: FileText },
    { key: "qa" as const, label: "Q&A", icon: MessageSquare },
  ];

  const projectPaperIds = project.papers.map((p) => p.id);

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="border-b border-nord-400 bg-nord-500/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-3 py-3">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push("/")} className="text-nord-300 hover:text-nord-100">
              <ArrowLeft size={18} />
            </button>
            <h1 className="text-lg font-semibold text-nord-50">{project.name}</h1>
            {project.description && (
              <span className="text-sm text-nord-300 hidden sm:block">{project.description}</span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-nord-400 bg-nord-500/50">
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
        <div className="flex-1 max-w-6xl mx-auto px-3 w-full flex flex-col min-h-0">
          {tab === "papers" && (
            <div className="overflow-y-auto min-h-0">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="pt-4 pb-4">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-nord-300">{project.papers.length} paper(s)</p>
                  <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}>
                    <Plus size={14} className="mr-1" /> Add Paper
                  </Button>
                </div>

                <div className="space-y-2">
                  {project.papers.map((paper) => (
                    <div key={paper.id} className="bg-nord-500 border border-nord-400 rounded-lg p-3 flex items-center justify-between group">
                      <Link href={`/papers/${paper.id}`} className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-nord-50 truncate">{paper.title || "Untitled"}</p>
                        {paper.authors && <p className="text-xs text-nord-300 truncate">{paper.authors}</p>}
                      </Link>
                      <button onClick={() => removePaper(paper.id)} className="text-nord-300 hover:text-nord-red opacity-0 group-hover:opacity-100 transition-opacity ml-2">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {project.papers.length === 0 && (
                    <p className="text-sm text-nord-300 text-center py-8">No papers in this project</p>
                  )}
                </div>

              {/* Add Paper Dialog */}
              {addOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setAddOpen(false)}>
                  <div className="bg-nord-500 border border-nord-400 rounded-xl p-6 w-full max-w-lg mx-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                    <h2 className="text-lg font-semibold text-nord-50 mb-4">Add Paper to Project</h2>
                    <div className="space-y-2">
                      {allPapers
                        .filter((p) => !projectPaperIds.includes(p.id))
                        .map((paper) => (
                          <button
                            key={paper.id}
                            onClick={() => addPaper(paper.id)}
                            className="w-full text-left bg-nord-500 hover:bg-nord-400 rounded-lg p-3 transition-colors"
                          >
                            <p className="text-sm font-medium text-nord-50 truncate">{paper.title || "Untitled"}</p>
                          </button>
                        ))}
                      {allPapers.filter((p) => !projectPaperIds.includes(p.id)).length === 0 && (
                        <p className="text-sm text-nord-300 text-center py-4">No papers available</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              </motion.div>
            </div>
          )}

          {tab === "qa" && (
            <div className="flex-1 flex flex-col min-h-0">
              <ChatPanel paperIds={projectPaperIds} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
