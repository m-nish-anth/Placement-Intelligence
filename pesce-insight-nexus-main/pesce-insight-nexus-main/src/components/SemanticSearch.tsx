import { useState, useRef, useEffect } from "react";
import { Search, Loader2, Sparkles, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { semanticSearch, type SemanticSearchResult } from "@/services/analyticsService";

export function SemanticSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SemanticSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setOpen(true);
    try {
      const data = await semanticSearch(query, 0.45, 8);
      setResults(data);
    } finally {
      setLoading(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSearch} className="relative group">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)] opacity-70" />
        </div>
        <input
          ref={inputRef}
          type="text"
          className="w-full pl-9 pr-10 py-2.5 bg-[var(--surface)] border border-[var(--border)] rounded-xl text-xs font-medium text-[var(--foreground)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:border-[var(--primary)]/50 transition-all"
          placeholder="Semantic Search (e.g. 'AI-driven healthcare startups')..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--primary)]" />}
          {query && !loading && (
            <button type="button" onClick={clearSearch} className="text-[var(--muted)] hover:text-[var(--foreground)] transition-colors">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </form>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full mt-2 left-0 w-full bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden z-50"
          >
            <div className="px-3 py-2 border-b border-[var(--border)] flex items-center justify-between">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[var(--muted)]">
                Vector Intelligence Results
              </span>
              <span className="text-[9px] font-mono text-[var(--primary)]">
                {results.length} matches
              </span>
            </div>

            {results.length === 0 && !loading && (
              <div className="px-4 py-8 text-center">
                <Search className="h-6 w-6 text-[var(--muted)] mx-auto mb-2 opacity-40" />
                <p className="text-[10px] text-[var(--muted)] font-semibold">
                  No semantic matches found. Try a broader query.
                </p>
              </div>
            )}

            <div className="max-h-[320px] overflow-y-auto">
              {results.map((r, i) => {
                const pct = Math.round(r.similarity * 100);
                return (
                  <motion.div
                    key={r.company_id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="px-4 py-3 hover:bg-[var(--primary)]/5 cursor-pointer flex items-center justify-between gap-3 border-b border-[var(--border)]/50 last:border-0 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-[var(--primary)]/10 border border-[var(--primary)]/20 flex items-center justify-center text-[10px] font-black text-[var(--primary)] shrink-0">
                        {(r.name || "?")[0].toUpperCase()}
                      </div>
                      <span className="text-xs font-bold text-[var(--foreground)] truncate">
                        {r.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-1.5 w-16 bg-[var(--border)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct > 80 ? "#10b981" : pct > 60 ? "#f59e0b" : "#ef4444",
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-mono font-bold text-[var(--muted)] w-10 text-right">
                        {pct}%
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
