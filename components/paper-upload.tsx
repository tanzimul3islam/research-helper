"use client";

import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UploadIllustration } from "@/components/illustrations/paper-illustration";
import { motion, AnimatePresence } from "framer-motion";
import { X, Upload, Link as LinkIcon, Loader2 } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  onParsed: (paper: { id: string; title: string }) => void;
}

export function PaperUpload({ open, onClose, onParsed }: Props) {
  const [mode, setMode] = useState<"file" | "arxiv">("file");
  const [file, setFile] = useState<File | null>(null);
  const [arxivId, setArxivId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleSubmit() {
    setLoading(true);
    setError("");
    const form = new FormData();
    if (mode === "file" && file) {
      form.append("file", file);
    } else if (mode === "arxiv" && arxivId) {
      form.append("arxiv_id", arxivId.replace(/^.*arxiv\.org\/(abs|pdf)\//, ""));
    } else {
      setError("Please provide a file or ArXiv ID");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/parse", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onParsed(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="bg-nord-500 border border-nord-400 rounded-xl p-6 w-full max-w-md mx-4 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-nord-50">Add Paper</h2>
              <button onClick={onClose} className="text-nord-300 hover:text-nord-100">
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setMode("file")}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${mode === "file" ? "bg-nord-primary text-white" : "bg-nord-500 text-nord-200 hover:text-nord-100"}`}
              >
                <Upload size={14} className="inline mr-1" /> Upload
              </button>
              <button
                onClick={() => setMode("arxiv")}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${mode === "arxiv" ? "bg-nord-primary text-white" : "bg-nord-500 text-nord-300 hover:text-nord-100"}`}
              >
                <LinkIcon size={14} className="inline mr-1" /> ArXiv
              </button>
            </div>

            {mode === "file" ? (
              <div
                onClick={() => fileRef.current?.click()}
                className="border-2 border-dashed border-nord-400 rounded-lg p-8 text-center cursor-pointer hover:border-nord-accent transition-colors"
              >
                <UploadIllustration className="w-20 h-20 mx-auto mb-3" />
                <p className="text-sm text-nord-300">
                  {file ? file.name : "Click to upload PDF"}
                </p>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <label className="text-sm text-nord-300">ArXiv ID or URL</label>
                <Input
                  placeholder="e.g. 2408.09869 or https://arxiv.org/abs/2408.09869"
                  value={arxivId}
                  onChange={(e) => setArxivId(e.target.value)}
                />
              </div>
            )}

            {error && <p className="text-nord-red text-sm mt-3">{error}</p>}

            <div className="flex gap-2 mt-4 justify-end">
              <Button variant="ghost" onClick={onClose}>Cancel</Button>
              <Button onClick={handleSubmit} disabled={loading}>
                {loading ? <Loader2 size={16} className="animate-spin mr-1" /> : null}
                {loading ? "Parsing..." : "Add Paper"}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
