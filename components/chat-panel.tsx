"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { ChatIllustration } from "@/components/illustrations/paper-illustration";
import { motion } from "framer-motion";
import { Send, Loader2, Plus, Trash2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Session {
  id: string;
  paper_id: string | null;
  project_id: string | null;
  name: string;
  messages: string;
  created_at: string;
  updated_at: string;
}

interface Props {
  paperIds: string[];
  projectId?: string;
}

function CodeBlock({ className, children, ...props }: { className?: string; children?: React.ReactNode; [key: string]: unknown }) {
  const match = /language-(\w+)/.exec(className || "");
  const code = String(children).replace(/\n$/, "");
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (match) {
    return (
      <div className="relative group rounded-lg overflow-hidden my-3 border border-nord-400">
        <div className="flex items-center justify-between bg-nord-700 px-4 py-1.5 text-xs text-nord-300">
          <span>{match[1]}</span>
          <button onClick={handleCopy} className="hover:text-nord-100 transition-colors">
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <SyntaxHighlighter
          style={oneDark}
          language={match[1]}
          customStyle={{ margin: 0, borderRadius: 0 }}
          PreTag="div"
        >
          {code}
        </SyntaxHighlighter>
      </div>
    );
  }

  return (
    <code className="bg-nord-500 px-1.5 py-0.5 rounded text-sm text-nord-accent" {...props}>
      {children}
    </code>
  );
}

function FiguresBelow({ text, figureData }: { text: string; figureData: Map<string, { page: number; url: string }[]> }) {
  const pageRefs = useMemo(() => {
    const refs = new Set<number>();
    const matches = text.matchAll(/(?:figure\s+on\s+)?page\s+(\d+)/gi);
    for (const m of matches) {
      const p = parseInt(m[1], 10);
      if (p > 0) refs.add(p);
    }
    return refs;
  }, [text]);

  const figures = useMemo(() => {
    if (pageRefs.size === 0) return [];
    return [...figureData.values()]
      .flat()
      .filter((f) => pageRefs.has(f.page));
  }, [pageRefs, figureData]);

  if (figures.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-3 mt-3">
      {figures.map((f, i) => (
        <figure key={i} className="border border-nord-400 rounded-lg overflow-hidden bg-nord-600">
          <img src={f.url} alt={`Figure on page ${f.page}`} className="max-w-full h-auto" loading="lazy" />
          <figcaption className="text-xs text-nord-300 px-3 py-1.5 border-t border-nord-400">
            Figure on page {f.page}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function ChatPanel({ paperIds, projectId }: Props) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);

  const entityKey = projectId || paperIds[0];

  const loadSessions = useCallback(async () => {
    if (!entityKey) return;
    const params = projectId ? `project_id=${projectId}` : `paper_id=${paperIds[0]}`;
    const res = await fetch(`/api/sessions?${params}`);
    if (!res.ok) return;
    const list: Session[] = await res.json();
    setSessions(list);
    if (list.length > 0) {
      setActiveId(list[0].id);
      try { setMessages(JSON.parse(list[0].messages)); } catch { setMessages([]); }
    }
    setInitLoading(false);
  }, [entityKey, projectId, paperIds]);

  useEffect(() => { loadSessions(); }, [loadSessions]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auto-name session from first user message
  useEffect(() => {
    if (activeId && messages.length === 1 && messages[0].role === "user" && prevMsgCountRef.current === 0) {
      const name = messages[0].content.length > 50
        ? messages[0].content.slice(0, 50) + "…"
        : messages[0].content;
      fetch(`/api/sessions/${activeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      setSessions((prev) => prev.map((s) => s.id === activeId ? { ...s, name } : s));
    }
    prevMsgCountRef.current = messages.length;
  }, [messages, activeId]);

  const getDisplayName = (s: Session): string => {
    try {
      const msgs: Message[] = JSON.parse(s.messages);
      const first = msgs.find((m) => m.role === "user");
      if (first) {
        return first.content.length > 50
          ? first.content.slice(0, 50) + "…"
          : first.content;
      }
    } catch {}
    return s.name;
  };

  const saveMessages = useCallback(async (msgs: Message[]) => {
    if (!activeId) return;
    await fetch(`/api/sessions/${activeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: JSON.stringify(msgs) }),
    });
    setSessions((prev) => prev.map((s) => s.id === activeId ? { ...s, messages: JSON.stringify(msgs) } : s));
  }, [activeId]);

  async function switchSession(id: string) {
    if (id === activeId) return;
    setActiveId(id);
    const session = sessions.find((s) => s.id === id);
    if (session) {
      try { setMessages(JSON.parse(session.messages)); } catch { setMessages([]); }
    }
  }

  async function newSession() {
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(projectId ? { projectId } : { paperId: paperIds[0] }),
    });
    if (!res.ok) return;
    const s = await res.json();
    setSessions((prev) => [{ ...s, paper_id: paperIds[0] || null, project_id: projectId || null, created_at: "", updated_at: "" }, ...prev]);
    setActiveId(s.id);
    setMessages([]);
  }

  async function deleteSession(id: string) {
    await fetch(`/api/sessions/${id}`, { method: "DELETE" });
    setSessions((prev) => prev.filter((s) => s.id !== id));
    if (activeId === id) {
      const remaining = sessions.filter((s) => s.id !== id);
      if (remaining.length > 0) {
        switchSession(remaining[0].id);
      } else {
        setActiveId(null);
        setMessages([]);
        newSession();
      }
    }
  }

  async function handleSend() {
    if (!input.trim() || loading) return;
    const question = input.trim();
    setInput("");

    let sessionId = activeId;
    if (!sessionId) {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projectId ? { projectId } : { paperId: paperIds[0] }),
      });
      if (!res.ok) return;
      const s = await res.json();
      sessionId = s.id;
      setActiveId(s.id);
      setSessions((prev) => [{ ...s, paper_id: paperIds[0] || null, project_id: projectId || null, created_at: "", updated_at: "" }, ...prev]);
    }

    const userMsg: Message = { role: "user", content: question };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paperIds, projectId, question }),
      });

      if (!res.ok) {
        const err = await res.json();
        const errMsgs = [...newMessages, { role: "assistant" as const, content: `Error: ${err.error}` }];
        setMessages(errMsgs);
        saveMessages(errMsgs);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) return;

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      const decoder = new TextDecoder();
      let done = false;
      let assistantMsg = "";

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          assistantMsg += decoder.decode(value, { stream: true });
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: "assistant", content: assistantMsg };
            return updated;
          });
        }
      }

      const finalMsgs = [...newMessages, { role: "assistant" as const, content: assistantMsg }];
      saveMessages(finalMsgs);
    } catch {
      const errMsgs = [...newMessages, { role: "assistant" as const, content: "Connection error" }];
      setMessages(errMsgs);
      saveMessages(errMsgs);
    } finally {
      setLoading(false);
    }
  }

  // Fetch figure data for all papers
  const [figureData, setFigureData] = useState<Map<string, { page: number; url: string }[]>>(new Map());
  useEffect(() => {
    async function load() {
      const map = new Map<string, { page: number; url: string }[]>();
      for (const pid of paperIds) {
        try {
          const res = await fetch(`/api/papers/${pid}`);
          if (!res.ok) continue;
          const paper = await res.json();
          const parsed = JSON.parse(paper.parsed_json || "{}");
          const figs: unknown[] = parsed.figures || [];
          const urls = figs
            .filter((f): f is { page: number; filename: string; ext: string } =>
              typeof f === "object" && f !== null && "filename" in f
            )
            .map((f) => ({ page: f.page, url: `/api/figures/${pid}/${f.filename}` }));
          if (urls.length > 0) map.set(pid, urls);
        } catch {}
      }
      setFigureData(map);
    }
    if (paperIds.length > 0) load();
  }, [paperIds]);

  if (initLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 size={20} className="animate-spin text-nord-300" />
      </div>
    );
  }

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-48 shrink-0 border-r border-nord-400 bg-nord-500 flex flex-col h-full">
        <div className="p-3 border-b border-nord-400">
          <Button size="sm" variant="outline" onClick={newSession} className="w-full justify-start gap-1.5">
            <Plus size={14} /> New Chat
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto overview-scroll p-2 space-y-0.5">
          {sessions.map((s) => {
            const display = getDisplayName(s);
            return (
              <div key={s.id} className="group flex items-center rounded-lg hover:bg-nord-500/50">
                <button
                  onClick={() => switchSession(s.id)}
                  className={`flex-1 text-left text-sm truncate px-3 py-2 rounded-lg transition-colors ${
                    s.id === activeId ? "bg-nord-500 text-nord-50" : "text-nord-300"
                  }`}
                >
                  {display}
                </button>
                <button
                  onClick={() => deleteSession(s.id)}
                  className="mr-1 text-nord-400 hover:text-nord-red opacity-0 group-hover:opacity-100 transition-opacity p-1 shrink-0"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
          {sessions.length === 0 && (
            <p className="text-xs text-nord-400 text-center py-4">No chats yet</p>
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 overflow-y-auto overview-scroll px-3 py-4 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-nord-300 gap-3">
              <ChatIllustration className="w-24 h-24 opacity-50" />
              <p className="text-sm">Ask anything about this paper</p>
            </div>
          )}
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-2 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-nord-primary text-white"
                    : "bg-nord-500 text-nord-100"
                }`}
              >
                {msg.role === "assistant" ? (
                  <div className="prose prose-sm max-w-none [&_pre]:!mt-0 [&_pre]:!mb-0">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a({ href, children, ...props }) {
                          return <a href={href} className="text-nord-accent underline underline-offset-2 decoration-nord-accent/40 hover:decoration-nord-accent transition-all" target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
                        },
                        code({ className, children, ...props }) {
                          return <CodeBlock className={className} {...props}>{children}</CodeBlock>;
                        },
                      }}
                    >
                      {msg.content || (loading && i === messages.length - 1 ? "..." : "")}
                    </ReactMarkdown>
                  </div>
                ) : (
                  msg.content
                )}
                {msg.role === "assistant" && msg.content && (
                  <FiguresBelow text={msg.content} figureData={figureData} />
                )}
              </div>
            </motion.div>
          ))}
          <div ref={endRef} />
        </div>

        <div className="border-t border-nord-400 px-3 py-3">
          <div className="flex gap-2">
            <input
              className="flex-1 bg-nord-500 border border-nord-400 rounded-lg px-4 py-2 text-sm text-nord-100 placeholder:text-nord-300 focus:outline-none focus:ring-2 focus:ring-nord-accent/50"
              placeholder="Ask a question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
              disabled={loading}
            />
            <Button size="icon" onClick={handleSend} disabled={loading || !input.trim()}>
              {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
