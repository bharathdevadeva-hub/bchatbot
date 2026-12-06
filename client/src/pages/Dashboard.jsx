import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import {
  Sparkles, Mic, Send, MessageSquare, ClipboardList, CalendarDays,
  Megaphone, Wallet, GraduationCap, BookOpen, ArrowRight, Clock
 } from "lucide-react";

const QUICK_ACTIONS = [
  { label: "Ask CampusAI", desc: "Ask any college question", icon: MessageSquare, to: "/chat", color: "bg-accent text-primary" },
  { label: "Exam Information", desc: "Schedules & notifications", icon: ClipboardList, to: "/exams", color: "bg-accent text-primary" },
  { label: "Timetable", desc: "Check today's classes", icon: CalendarDays, to: "/timetable", color: "bg-accent text-primary" },
  { label: "College Notices", desc: "Latest announcements", icon: Megaphone, to: "/notices", color: "bg-accent text-primary" },
  { label: "Fees", desc: "Check fee information", icon: Wallet, to: "/fees", color: "bg-accent text-primary" },
  { label: "Placements", desc: "Explore placement info", icon: GraduationCap, to: "/placements", color: "bg-accent text-primary" },
];

const EXAMPLES = [
  "When are the semester exams?",
  "Who is the CSE HOD?",
  "Show today's timetable.",
  "What documents are needed for scholarships?",
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ notices: 0, exams: 0, placements: 0 });
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    Promise.all([
      base44.entities.Notice.list().catch(() => []),
      base44.entities.Exam.list().catch(() => []),
      base44.entities.Placement.list().catch(() => []),
    ]).then(([n, e, p]) => setStats({ notices: n.length, exams: e.length, placements: p.length }));
  }, []);

  useEffect(() => {
    const timerId = window.setInterval(() => setCurrentTime(new Date()), 1000);
    return () => window.clearInterval(timerId);
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = (user?.full_name || "Student").split(" ")[0];

  const handleAsk = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/chat?q=${encodeURIComponent(query)}`);
  };

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-6xl mx-auto">
      <div className="mb-6 animate-float-up flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-display text-3xl md:text-5xl font-extrabold text-foreground">
            {greeting}, {firstName} <span className="wave-hand inline-block">👋</span>
          </h1>
          <p className="mt-2 text-xl md:text-2xl font-normal text-muted-foreground">How can CampusAI help you today?</p>
        </div>
        <div className="flex items-center gap-3 self-end rounded-2xl border border-primary/25 bg-card px-4 py-3 shadow-sm sm:shrink-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Local time</p>
            <time dateTime={currentTime.toISOString()} className="block font-mono text-lg font-semibold tabular-nums text-foreground">
              {currentTime.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
            </time>
            <p className="text-xs text-muted-foreground">
              {currentTime.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
            </p>
          </div>
        </div>
      </div>

      <div className="relative mb-8 animate-float-up" style={{ animationDelay: "60ms" }}>
        <div className="absolute -inset-1 rounded-[28px] bg-primary/15 blur-[2px]" />
        <form onSubmit={handleAsk} className="relative flex items-center gap-2 rounded-[28px] border border-border bg-card pl-5 pr-2 py-2 shadow-lg shadow-black/10">
          <Sparkles className="w-5 h-5 text-primary shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything about your college…"
            className="flex-1 bg-transparent outline-none text-[15px] md:text-base placeholder:text-muted-foreground py-2 text-foreground"
          />
          <button type="button" className="p-2.5 rounded-2xl text-muted-foreground hover:bg-muted transition-colors" aria-label="Voice">
            <Mic className="w-5 h-5" />
          </button>
          <button type="submit" className="p-2.5 rounded-2xl bg-primary text-primary-foreground shadow-md shadow-black/20 disabled:opacity-40 transition-opacity" aria-label="Send">
            <Send className="w-5 h-5" />
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2.5 md:gap-3">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => navigate(`/chat?q=${encodeURIComponent(ex)}`)}
              className="min-h-[42px] rounded-full border border-border bg-muted/70 px-4 py-2 text-left text-sm md:text-[15px] text-foreground transition-all duration-200 hover:border-primary/50 hover:bg-accent hover:text-accent-foreground shadow-sm"
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      <h2 className="font-display font-bold text-lg mb-3">Quick Actions</h2>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4 mb-8">
        {QUICK_ACTIONS.map(({ label, desc, icon: Icon, to, color }, i) => (
          <button
            key={label}
            onClick={() => navigate(to)}
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 md:p-5 text-left hover:shadow-md hover:-translate-y-0.5 transition-all animate-float-up"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <div className={`w-11 h-11 rounded-xl ${color} flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-sm md:text-base">{label}</h3>
            <p className="text-xs md:text-sm text-muted-foreground mt-0.5">{desc}</p>
            <ArrowRight className="w-4 h-4 text-muted-foreground absolute top-4 right-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
          </button>
        ))}
      </div>

      <h2 className="font-display font-bold text-lg mb-3">Overview</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        {[
          { label: "Active Notices", value: stats.notices, icon: Megaphone, color: "text-amber-500" },
          { label: "Upcoming Exams", value: stats.exams, icon: ClipboardList, color: "text-rose-500" },
          { label: "Placement Drives", value: stats.placements, icon: GraduationCap, color: "text-emerald-400" },
          { label: "Departments", value: 6, icon: BookOpen, color: "text-primary" },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-4">
            <Icon className={`w-5 h-5 ${color} mb-2`} />
            <div className="text-2xl font-bold font-display">{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}