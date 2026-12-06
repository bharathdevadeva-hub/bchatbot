import React from "react";

export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="w-7 h-7 rounded-lg gradient-ai flex items-center justify-center shrink-0">
        <span className="text-white text-[11px] font-bold">AI</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse-dot" style={{ animationDelay: "0ms" }} />
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse-dot" style={{ animationDelay: "200ms" }} />
        <span className="w-2 h-2 rounded-full bg-primary animate-pulse-dot" style={{ animationDelay: "400ms" }} />
        <span className="text-sm text-muted-foreground ml-1.5">CampusAI is processing your question...</span>
      </div>
    </div>
  );
}
