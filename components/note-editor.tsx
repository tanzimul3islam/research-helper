"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Loader2 } from "lucide-react";

interface Note {
  id: string;
  paper_id: string;
  section_heading: string | null;
  content: string;
  tags: string;
  created_at: string;
}

interface Props {
  paperId: string;
}

export function NoteEditor({ paperId }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [newContent, setNewContent] = useState("");
  const [newSection, setNewSection] = useState("");
  const [saving, setSaving] = useState(false);

  const loadNotes = useCallback(async () => {
    const res = await fetch(`/api/notes?paper_id=${paperId}`);
    if (res.ok) setNotes(await res.json());
    setLoading(false);
  }, [paperId]);

  useEffect(() => { loadNotes(); }, [loadNotes]);

  async function addNote() {
    if (!newContent.trim()) return;
    setSaving(true);
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paperId, sectionHeading: newSection || undefined, content: newContent }),
    });
    if (res.ok) {
      setNewContent("");
      setNewSection("");
      await loadNotes();
    }
    setSaving(false);
  }

  async function deleteNote(id: string) {
    await fetch(`/api/notes?id=${id}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-32">
        <Loader2 size={20} className="animate-spin text-nord-300" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <input
          className="w-full bg-nord-500 border border-nord-400 rounded-lg px-3 py-1.5 text-xs text-nord-300 placeholder:text-nord-400 focus:outline-none"
          placeholder="Section heading (optional)"
          value={newSection}
          onChange={(e) => setNewSection(e.target.value)}
        />
        <textarea
          className="w-full bg-nord-500 border border-nord-400 rounded-lg px-3 py-2 text-sm text-nord-100 placeholder:text-nord-300 focus:outline-none focus:ring-2 focus:ring-nord-accent/50 resize-none"
          rows={3}
          placeholder="Write a note..."
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
        />
        <Button size="sm" onClick={addNote} disabled={saving || !newContent.trim()}>
          {saving ? <Loader2 size={14} className="animate-spin mr-1" /> : <Plus size={14} className="mr-1" />}
          Add Note
        </Button>
      </div>

      <div className="space-y-2 max-h-[400px] overflow-y-auto">
        {notes.map((note) => (
          <div key={note.id} className="bg-nord-500 rounded-lg p-3 group">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                {note.section_heading && (
                  <p className="text-xs text-nord-accent font-medium mb-1">{note.section_heading}</p>
                )}
                <p className="text-sm text-nord-100 whitespace-pre-wrap">{note.content}</p>
                <p className="text-xs text-nord-300 mt-1">
                  {new Date(note.created_at).toLocaleDateString()}
                </p>
              </div>
              <button
                onClick={() => deleteNote(note.id)}
                className="text-nord-300 hover:text-nord-red opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
        {notes.length === 0 && (
          <p className="text-sm text-nord-300 text-center py-8">No notes yet</p>
        )}
      </div>
    </div>
  );
}
