import React, { useState, useRef, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import AIAnswerCard from "@/components/AIAnswerCard";
import TypingIndicator from "@/components/TypingIndicator";
import { apiUrl } from "@/lib/api";
import { Send, Mic, Globe, Volume2, Sparkles, TriangleAlert } from "lucide-react";

const SUGGESTIONS = [
  "What's today's timetable?",
  "When is the next exam?",
  "How can I apply for a scholarship?",
  "Show CSE faculty.",
  "What are the placement requirements?",
  "Where is the central library?",
];

const LANGUAGES = ["English", "Telugu", "Hindi"];

export default function AIChat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState("English");
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState("");
  const scrollRef = useRef(null);
  const recognitionRef = useRef(null);
  const [searchParams] = useSearchParams();
  const lastQuestionRef = useRef("");

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  useEffect(() => {
    const q = searchParams.get("q") || "";

    if (!q) {
      lastQuestionRef.current = "";
      return;
    }

    if (q !== lastQuestionRef.current) {
      lastQuestionRef.current = q;
      ask(q);
    }
  }, [searchParams]);

  const ask = async (question) => {
    const q = question.trim();
    if (!q || loading) return;
    const history = messages
      .filter((message) => message.role === "user" || message.role === "ai")
      .slice(-10)
      .map((message) => ({
        role: message.role === "ai" ? "assistant" : "user",
        content: message.role === "ai" ? message.answer : message.content,
      }));
    const userMsg = { role: "user", content: q };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);
    try {
      const response = await fetch(apiUrl("/api/ai/chat"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          question: q,
          language,
          history,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || `CampusAI request failed (${response.status}).`);
      }
      const timestamp = Date.now();
      setMessages((m) => [
        ...m,
        {
          role: "ai",
          answer: data.answer || "I couldn't find this information in the available college sources.",
          confidence: data.confidence || "Medium",
          sources: data.sources || [],
          sourceDetails: data.source_details || [],
          related: data.related_questions || [],
          timestamp,
        },
      ]);
    } catch (error) {
      console.error("CampusAI invoke failed:", error);
      setMessages((m) => [
        ...m,
        {
          role: "error",
          content: error instanceof Error ? error.message : "Something went wrong reaching CampusAI. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleMic = () => {
    // @ts-ignore
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setMicError("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    setMicError("");
    const rec = new SR();
    rec.lang = language === "Telugu" ? "te-IN" : language === "Hindi" ? "hi-IN" : "en-US";
    rec.interimResults = false;
    rec.onstart = () => {
      setMicError("");
      setListening(true);
    };
    rec.onend = () => setListening(false);
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript?.trim();
      if (!text) {
        setMicError("No speech was recognized. Check your microphone and try again.");
        return;
      }
      setInput(text);
      ask(text);
    };
    rec.onerror = (event) => {
      setListening(false);
      const messages = {
        "audio-capture": "No microphone was detected. Check that your microphone is connected and enabled.",
        "not-allowed": "Microphone access is blocked. Allow microphone permission for this site, then try again.",
        "service-not-allowed": "The browser speech service is blocked. Try Chrome or Edge and check your connection.",
        "no-speech": "No speech was detected. Check your microphone and try again.",
        network: "The browser speech service could not be reached. Check your connection and try again.",
      };
      setMicError(messages[event.error] || (event.error === "aborted" ? "" : "Voice input failed. Check microphone permission and try again."));
    };
    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
      setMicError("Voice input could not start. Check microphone permission and try again.");
    }
  };

  const speak = (text) => {
    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(text);
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  };

  return (
    <div className="flex flex-col h-screen md:h-[calc(100vh-0px)]">
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-lg border-b border-border px-4 md:px-6 py-3.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl gradient-ai flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight text-foreground">CampusAI Assistant</h1>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse-dot" />
              <span className="text-xs text-muted-foreground">Online · Ask me anything about your college</span>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-1.5 bg-muted rounded-full px-1 py-1">
            <Globe className="w-3.5 h-3.5 text-muted-foreground ml-1.5" />
            {LANGUAGES.map((l) => (
              <button
                key={l}
                onClick={() => setLanguage(l)}
                className={`text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                  language === l ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-4 md:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.length === 0 && !loading && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-2xl gradient-ai mx-auto flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h2 className="font-display text-xl font-bold mb-1">How can I help you today?</h2>
              <p className="text-muted-foreground text-sm mb-6">Try asking one of these:</p>
              <div className="grid sm:grid-cols-2 gap-3 text-left">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => ask(s)}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 text-sm hover:border-primary/40 hover:shadow-sm transition-all text-left"
                  >
                    <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 text-xs font-bold">?</span>
                    <span className="text-foreground/80">{s}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, i) =>
            m.role === "user" ? (
              <div key={i} className="flex justify-end animate-float-up">
                <div className="max-w-[80%] rounded-2xl rounded-br-md gradient-ai px-4 py-2.5 text-white text-[15px] shadow-sm">
                  {m.content}
                </div>
              </div>
            ) : m.role === "error" ? (
              <div key={i} role="alert" className="flex max-w-[80%] items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-foreground">
                <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="m-0 font-semibold">CampusAI service error</p>
                  <p className="m-0 mt-1 text-sm text-muted-foreground">{m.content}</p>
                </div>
              </div>
            ) : (
              <div key={i} className="max-w-[80%]">
                <AIAnswerCard
                  answer={m.answer}
                  confidence={m.confidence}
                  sources={m.sources}
                  sourceDetails={m.sourceDetails}
                  relatedQuestions={m.related}
                  onRelatedClick={(q) => ask(q)}
                  lastUpdated={m.timestamp ? new Date(m.timestamp).toLocaleString() : undefined}
                />
                <button
                  onClick={() => speak(m.answer)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Listen
                </button>
              </div>
            )
          )}

          {loading && (
            <div className="max-w-[80%]">
              <TypingIndicator />
            </div>
          )}
          <div ref={scrollRef} />
        </div>
      </div>

      <div className="sticky bottom-0 bg-background/80 backdrop-blur-lg border-t border-border px-4 md:px-6 py-3">
        <div className="max-w-3xl mx-auto">
          {listening && (
            <div className="mb-2 flex items-center gap-2 text-sm text-primary">
              <span className="flex items-end gap-0.5 h-4">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className="w-1 bg-primary rounded-full animate-pulse-dot" style={{ height: "100%", animationDelay: `${i * 120}ms` }} />
                ))}
              </span>
              🎤 Listening...
            </div>
          )}
          {micError && <p role="alert" className="mb-2 text-sm text-destructive">{micError}</p>}
          <form
            onSubmit={(e) => { e.preventDefault(); ask(input); }}
            className="flex items-center gap-2 rounded-2xl border border-border bg-card pl-4 pr-1.5 py-1.5 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 transition-all"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about your college…"
              className="flex-1 bg-transparent outline-none text-[15px] placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={handleMic}
              className={`p-2.5 rounded-xl transition-colors ${listening ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"}`}
              aria-label={listening ? "Stop voice input" : "Start voice input"}
              aria-pressed={listening}
            >
              <Mic className="w-5 h-5" />
            </button>
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="p-2.5 rounded-xl gradient-ai text-white disabled:opacity-40 transition-opacity"
              aria-label="Send"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}