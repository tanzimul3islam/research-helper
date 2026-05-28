"use client";

import { useState, useEffect, useCallback } from "react";
import { PaperUpload } from "@/components/paper-upload";
import { PaperIllustration } from "@/components/illustrations/paper-illustration";
import { motion } from "framer-motion";
import { Plus, Trash2, ExternalLink, Loader2, FolderPlus, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { uid } from "@/lib/id";
import Link from "next/link";

interface Paper {
  id: string;
  title: string;
  authors: string;
  year: number;
  tags: string;
  status: string;
  parsed_json: string;
  created_at: string;
}

interface Project {
  id: string;
  name: string;
  description: string;
  created_at: string;
}

export default function Home() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [projectOpen, setProjectOpen] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [view, setView] = useState<"papers" | "projects">("papers");

  const load = useCallback(async () => {
    const [pRes, prRes] = await Promise.all([
      fetch("/api/papers"),
      fetch("/api/projects"),
    ]);
    if (pRes.ok) setPapers(await pRes.json());
    if (prRes.ok) setProjects(await prRes.json());
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function deletePaper(id: string) {
    if (!confirm("Delete this paper and all its data?")) return;
    await fetch(`/api/papers/${id}`, { method: "DELETE" });
    setPapers((prev) => prev.filter((p) => p.id !== id));
  }

  async function createProject() {
    if (!projectName.trim()) return;
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: projectName }),
    });
    if (res.ok) {
      const p = await res.json();
      setProjects((prev) => [p, ...prev]);
      setProjectOpen(false);
      setProjectName("");
    }
  }

  function paperTitle(paper: Paper): string {
    if (paper.title && paper.title !== "Untitled") return paper.title;
    try {
      const parsed = JSON.parse(paper.parsed_json || "{}");
      if (parsed.title) return parsed.title;
    } catch {}
    return "Untitled";
  }

  const filtered = papers.filter((p) =>
    paperTitle(p).toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 size={24} className="animate-spin text-nord-accent" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col max-w-6xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <BookOpen className="text-nord-accent" size={28} />
          <h1 className="text-xl font-semibold text-nord-50">Research Helper</h1>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setProjectOpen(true)}>
            <FolderPlus size={14} className="mr-1" /> Project
          </Button>
          <Button size="sm" onClick={() => setUploadOpen(true)}>
            <Plus size={14} className="mr-1" /> Add Paper
          </Button>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex gap-1 mb-4">
        <button
          onClick={() => setView("papers")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${view === "papers" ? "bg-nord-primary text-white" : "text-nord-300 hover:text-nord-100"}`}
        >
          Papers {papers.length > 0 && `(${papers.length})`}
        </button>
        <button
          onClick={() => setView("projects")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${view === "projects" ? "bg-nord-primary text-white" : "text-nord-300 hover:text-nord-100"}`}
        >
          Projects {projects.length > 0 && `(${projects.length})`}
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <BookOpen size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-nord-300" />
        <Input
          className="pl-9"
          placeholder="Search papers..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {view === "papers" && (
        <>
          {filtered.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-nord-300 gap-4">
              <PaperIllustration className="w-32 h-32 opacity-30" />
              <p className="text-lg font-medium">No papers yet</p>
              <p className="text-sm">Upload a PDF or paste an ArXiv link to get started</p>
              <Button onClick={() => setUploadOpen(true)}>
                <Plus size={16} className="mr-1" /> Add Your First Paper
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((paper, i) => (
                <motion.div
                  key={paper.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="group bg-nord-500 border border-nord-400 rounded-xl p-4 hover:border-nord-accent/50 transition-all hover:shadow-lg mb-4"
                >
                  <Link href={`/papers/${paper.id}`} className="block">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant={paper.status === "ready" ? "green" : paper.status === "error" ? "red" : "yellow"}>
                        {paper.status}
                      </Badge>
                    </div>
                    <h3 className="text-sm font-medium text-nord-50 line-clamp-2 mb-1">
                      {paperTitle(paper)}
                    </h3>
                    {paper.authors && (
                      <p className="text-xs text-nord-300 line-clamp-1">{paper.authors}</p>
                    )}
                    {paper.year && (
                      <p className="text-xs text-nord-300 mt-1">{paper.year}</p>
                    )}
                  </Link>
                  <div className="flex gap-2 mt-3 pt-3 border-t border-nord-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Link href={`/papers/${paper.id}`} className="flex-1">
                      <Button size="sm" variant="ghost" className="w-full">
                        <ExternalLink size={12} className="mr-1" /> Open
                      </Button>
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => deletePaper(paper.id)}>
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </>
      )}

      {view === "projects" && (
        <>
          {projects.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-nord-300 gap-4">
              <p className="text-sm">No projects yet. Create one to group papers.</p>
              <Button size="sm" variant="outline" onClick={() => setProjectOpen(true)}>
                <FolderPlus size={14} className="mr-1" /> New Project
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((proj) => (
                <Link key={proj.id} href={`/projects/${proj.id}`}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-nord-500 border border-nord-400 rounded-xl p-4 hover:border-nord-accent/50 transition-all hover:shadow-lg"
                  >
                    <h3 className="text-sm font-medium text-nord-50">{proj.name}</h3>
                    {proj.description && (
                      <p className="text-xs text-nord-300 mt-1 line-clamp-2">{proj.description}</p>
                    )}
                  </motion.div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}

      {/* Upload Dialog */}
      <PaperUpload
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onParsed={(paper) => {
          setPapers((prev) => [{ ...paper, authors: "", year: 0, tags: "[]", parsed_json: "{}", status: "ready", created_at: new Date().toISOString() } as Paper, ...prev]);
        }}
      />

      {/* New Project Dialog */}
      {projectOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setProjectOpen(false)}>
          <div className="bg-nord-500 border border-nord-400 rounded-xl p-6 w-full max-w-sm mx-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-semibold text-nord-50 mb-4">New Project</h2>
            <Input
              placeholder="Project name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createProject()}
              autoFocus
            />
            <div className="flex gap-2 mt-4 justify-end">
              <Button variant="ghost" onClick={() => setProjectOpen(false)}>Cancel</Button>
              <Button onClick={createProject} disabled={!projectName.trim()}>Create</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
