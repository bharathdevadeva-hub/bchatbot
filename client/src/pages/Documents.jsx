import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import { FileText, UploadCloud, Sparkles, Loader2, Trash2, FileCheck2, Search, ArrowUpRight, RefreshCw } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { apiUrl } from "@/lib/api";

export default function Documents() {
  const navigate = useNavigate();
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [reindexingId, setReindexingId] = useState("");

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const response = await fetch(apiUrl("/api/documents"), { credentials: "include" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Could not load documents (${response.status}).`);
      setDocs(data.documents || []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Could not load your documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleFile = async (file) => {
    if (!file) return;
    setUploadError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(apiUrl("/api/documents"), {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Upload failed (${response.status}).`);
      toast({ title: "Document indexed", description: `${data.document.chunk_count} passages are ready to search.` });
      setResults([]);
      setHasSearched(false);
      await load();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not index this document.";
      setUploadError(message);
      toast({ title: "Upload failed", description: message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    const searchText = query.trim();
    if (!searchText) return;

    setSearching(true);
    setHasSearched(true);
    setSearchError("");
    setResults([]);
    try {
      const response = await fetch(apiUrl("/api/documents/search"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ query: searchText }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Search failed (${response.status}).`);
      setResults(data.results || []);
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : "Could not search your documents.");
    } finally {
      setSearching(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const response = await fetch(apiUrl(`/api/documents/${encodeURIComponent(id)}`), {
        method: "DELETE",
        credentials: "include",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Delete failed (${response.status}).`);
      setResults((current) => current.filter((result) => result.documentId !== id));
      await load();
      toast({ title: "Document deleted" });
    } catch (error) {
      toast({ title: "Could not delete", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    }
  };

  const handleReindex = async (id) => {
    setReindexingId(id);
    try {
      const response = await fetch(apiUrl(`/api/documents/${encodeURIComponent(id)}/reindex`), {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || `Re-index failed (${response.status}).`);
      toast({ title: "Document re-indexed", description: `${data.document.chunk_count} passages are ready, including readable image text.` });
      await load();
    } catch (error) {
      toast({ title: "Could not re-index", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setReindexingId("");
    }
  };

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-4xl mx-auto">
      <PageHeader icon={FileText} title="Search Your Documents" subtitle="Find relevant passages and ask CampusAI questions grounded in your files" />

      <section className="mb-8 border-b border-border pb-7">
        <h2 className="font-display font-bold text-lg mb-3">Search document contents</h2>
        <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-input bg-card px-4 focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => { setQuery(event.target.value); setHasSearched(false); setResults([]); }}
              placeholder="Ask about a deadline, policy, course, or topic..."
              className="h-12 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <button type="submit" disabled={searching || !query.trim()} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Search
          </button>
        </form>
        {searchError && <p role="alert" className="mt-3 text-sm text-destructive">{searchError}</p>}
        {results.length > 0 && (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3">
              <h3 className="m-0 text-sm font-semibold text-foreground">Relevant passages</h3>
              <span className="text-xs text-muted-foreground">{results.length} matches</span>
            </div>
            <div className="divide-y divide-border border-y border-border">
              {results.map((result, index) => (
                <article key={`${result.documentId}-${result.chunkIndex}`} className="py-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-primary">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">{result.documentName}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">Match {index + 1} · {Math.round(result.score * 100)}% relevance</span>
                  </div>
                  <p className="m-0 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{result.text}</p>
                  <button type="button" onClick={() => navigate(`/chat?q=${encodeURIComponent(query.trim())}`)} className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                    Ask CampusAI <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}
        {!searching && hasSearched && !searchError && results.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">No matching passages yet. Upload a document or try a different search.</p>
        )}
      </section>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]); }}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors mb-6 ${
          dragOver ? "border-primary bg-primary/5" : "border-border"
        }`}
      >
        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center mb-3">
          {uploading ? <Loader2 className="w-6 h-6 animate-spin" /> : <UploadCloud className="w-6 h-6" />}
        </div>
        <p className="font-medium mb-1">{uploading ? "Reading document text and images..." : "Drag & Drop your document here"}</p>
        <p className="text-sm text-muted-foreground mb-4">Supports searchable text in PDF, DOCX, and TXT files · 12 MB max</p>
        <label className="inline-flex items-center gap-2 rounded-xl gradient-ai text-white text-sm font-medium px-4 py-2.5 cursor-pointer">
          <UploadCloud className="w-4 h-4" /> {uploading ? "Indexing..." : "Upload Document"}
          <input type="file" className="hidden" accept=".pdf,.docx,.txt" disabled={uploading} onChange={(e) => { handleFile(e.target.files[0]); e.target.value = ""; }} />
        </label>
      </div>
      {uploadError && <p role="alert" className="mb-6 text-sm text-destructive">{uploadError}</p>}

      <h2 className="font-display font-bold text-lg mb-3">Your Documents</h2>
      {loadError && <p role="alert" className="mb-3 text-sm text-destructive">{loadError}</p>}
      {loading ? (
        <div className="space-y-2">{[0, 1].map((i) => <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />)}</div>
      ) : docs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
          No documents uploaded yet.
        </div>
      ) : (
        <div className="space-y-2">
          {docs.map((d) => (
            <div key={d.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5">
              <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{d.name}</div>
                <div className="text-xs text-muted-foreground">
                  {d.category} · {Math.ceil(d.size / 1024)} KB · {d.chunk_count} passages · <span className="text-emerald-500">{d.status}</span>
                </div>
              </div>
              <button
                onClick={() => { setQuery(`Summarize ${d.name}`); navigate(`/chat?q=${encodeURIComponent(`Summarize ${d.name}`)}`); }}
                className="text-sm text-primary font-medium hover:underline whitespace-nowrap"
              >
                Ask
              </button>
              {d.index_version < 2 && (
                <button
                  type="button"
                  onClick={() => handleReindex(d.id)}
                  disabled={Boolean(reindexingId)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap disabled:opacity-50"
                >
                  {reindexingId === d.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  {reindexingId === d.id ? "Re-indexing..." : "Re-index"}
                </button>
              )}
              <button onClick={() => handleDelete(d.id)} className="p-2 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex items-start gap-3 border-t border-border py-5">
        <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <p className="text-sm text-accent-foreground">
          Uploads are stored privately to your account and indexed for semantic search. Search results can also be sent to <button onClick={() => navigate("/chat")} className="text-primary font-medium hover:underline">AI Chat</button> for a cited answer.
        </p>
      </div>
    </div>
  );
}