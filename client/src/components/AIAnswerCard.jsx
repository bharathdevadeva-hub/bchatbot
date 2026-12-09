import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, Copy, ThumbsUp, ThumbsDown, Share2, Bookmark, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { toast } from "@/components/ui/use-toast";
import { apiUrl } from "@/lib/api";

const CONFIDENCE_STYLES = {
  High: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  Medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  Low: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

export default function AIAnswerCard({ answer, confidence = "High", sources = [], sourceDetails = [], relatedQuestions = [], onRelatedClick, lastUpdated }) {
  const [showSources, setShowSources] = useState(false);
  const [selectedSource, setSelectedSource] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const sourceDialogRef = useRef(null);

  useEffect(() => {
    const dialog = sourceDialogRef.current;
    if (!dialog) return;

    if (selectedSource && !dialog.open) dialog.showModal();
    if (!selectedSource && dialog.open) dialog.close();
  }, [selectedSource]);

  const handleCopy = () => {
    navigator.clipboard.writeText(answer);
    toast({ title: "Copied to clipboard" });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.entities.SavedAnswer.create({
        question: answer.slice(0, 80),
        answer,
        sources,
        confidence,
      });
      toast({ title: "Answer saved", description: "Find it in Saved Answers." });
    } catch {
      toast({ title: "Could not save", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "CampusAI Answer", text: answer }); } catch {}
    } else {
      navigator.clipboard.writeText(answer);
      toast({ title: "Answer copied to share" });
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-sm animate-float-up">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg gradient-ai flex items-center justify-center shrink-0">
          <span className="text-white text-[11px] font-bold">AI</span>
        </div>
        <span className="font-semibold text-sm">CampusAI</span>
        <span className={`ml-auto text-[11px] font-semibold px-2 py-0.5 rounded-full ${CONFIDENCE_STYLES[confidence] || CONFIDENCE_STYLES.High}`}>
          {confidence} confidence
        </span>
      </div>

      <p className="text-[15px] leading-relaxed text-foreground/90 whitespace-pre-wrap">{answer}</p>

      {sources.length > 0 && (
        <div className="mt-4 rounded-xl border border-border bg-muted/40">
          <button
            onClick={() => setShowSources((s) => !s)}
            className="w-full flex items-center gap-2 px-3 py-2.5 text-sm font-medium"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span className="text-emerald-600 dark:text-emerald-400">Verified College Information</span>
            <span className="text-muted-foreground text-xs ml-1">· {sources.length} source{sources.length !== 1 && "s"}</span>
            {showSources ? <ChevronUp className="w-4 h-4 ml-auto" /> : <ChevronDown className="w-4 h-4 ml-auto" />}
          </button>
          {showSources && (
            <div className="px-3 pb-3 space-y-2 border-t border-border pt-3">
              {sources.map((src, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <FileText className="w-4 h-4 text-primary" />
                  <span>{src}</span>
                  <button
                    type="button"
                    onClick={() => {
                      const detail = sourceDetails.find((source) => source.name === src);
                      if (detail?.file_url) {
                        window.open(apiUrl(detail.file_url), "_blank", "noopener,noreferrer");
                        return;
                      }
                      setSelectedSource({ name: src, excerpts: detail?.excerpts || [] });
                    }}
                    className="ml-auto text-xs text-primary font-medium hover:underline"
                  >
                    View Source
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <dialog
        ref={sourceDialogRef}
        onClose={() => setSelectedSource(null)}
        aria-labelledby="source-dialog-title"
        className="fixed left-1/2 top-1/2 m-0 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-lg border border-border bg-background p-6 text-foreground shadow-lg backdrop:bg-black/80"
      >
        <div className="mb-4">
          <h2 id="source-dialog-title" className="m-0 pr-8 text-lg font-semibold">{selectedSource?.name}</h2>
          <p className="m-0 mt-1 text-sm text-muted-foreground">Source material used for this answer.</p>
        </div>
        {selectedSource?.excerpts.length ? (
          <div className="max-h-[60vh] space-y-3 overflow-y-auto">
            {selectedSource.excerpts.map((excerpt, index) => (
              <p key={index} className="m-0 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {excerpt}
              </p>
            ))}
          </div>
        ) : (
          <p className="m-0 text-sm text-muted-foreground">
            No document excerpt is available for this source. It may refer to CampusAI’s built-in college information.
          </p>
        )}
        <button
          type="button"
          onClick={() => sourceDialogRef.current?.close()}
          className="mt-5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Close
        </button>
      </dialog>

      {lastUpdated && (
        <p className="text-[11px] text-muted-foreground mt-3">Last updated: {lastUpdated}</p>
      )}

      <div className="flex items-center gap-1 mt-4 pt-3 border-t border-border">
        <button onClick={handleCopy} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="Copy">
          <Copy className="w-4 h-4" />
        </button>
        <button onClick={handleSave} disabled={saving} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="Save">
          <Bookmark className="w-4 h-4" />
        </button>
        <button onClick={handleShare} className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="Share">
          <Share2 className="w-4 h-4" />
        </button>
        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setFeedback(feedback === "up" ? null : "up")}
            className={`p-2 rounded-lg transition-colors ${feedback === "up" ? "text-emerald-500 bg-emerald-500/10" : "text-muted-foreground hover:bg-muted"}`}
            title="Helpful"
          >
            <ThumbsUp className="w-4 h-4" />
          </button>
          <button
            onClick={() => setFeedback(feedback === "down" ? null : "down")}
            className={`p-2 rounded-lg transition-colors ${feedback === "down" ? "text-rose-500 bg-rose-500/10" : "text-muted-foreground hover:bg-muted"}`}
            title="Not helpful"
          >
            <ThumbsDown className="w-4 h-4" />
          </button>
        </div>
      </div>

      {relatedQuestions.length > 0 && onRelatedClick && (
        <div className="mt-4 pt-3 border-t border-border">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Related Questions</p>
          <div className="flex flex-col gap-1.5">
            {relatedQuestions.map((q, i) => (
              <button
                key={i}
                onClick={() => onRelatedClick(q)}
                className="text-left text-sm text-primary hover:underline truncate"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
