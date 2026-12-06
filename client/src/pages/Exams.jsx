import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { ClipboardList, Sparkles, FileText } from "lucide-react";

export default function Exams() {
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Exam.list()
      .then(setExams)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const sorted = [...exams].sort((a, b) => (a.date || "").localeCompare(b.date || ""));

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-5xl mx-auto">
      <PageHeader
        icon={ClipboardList}
        title="Exam Center"
        subtitle="Schedules, notifications, hall tickets & results"
        action={
          <button
            onClick={() => navigate("/chat?q=When is the next exam?")}
            className="inline-flex items-center gap-2 rounded-xl gradient-ai text-white text-sm font-medium px-4 py-2.5 shadow-sm"
          >
            <Sparkles className="w-4 h-4" /> Ask AI about Exams
          </button>
        }
      />

      <h2 className="font-display font-bold text-lg mb-3">Upcoming Exams</h2>
      {loading ? (
        <div className="h-64 rounded-2xl bg-muted animate-pulse" />
      ) : sorted.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <ClipboardList className="w-10 h-10 mx-auto mb-3 opacity-40" />
          No exams scheduled yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Subject</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Time</th>
                <th className="px-4 py-3 font-medium">Room</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => (
                <tr key={e.id} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-3.5 font-medium">{e.subject}</td>
                  <td className="px-4 py-3.5 text-muted-foreground">{e.date ? new Date(e.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"}</td>
                  <td className="px-4 py-3.5 text-muted-foreground">{e.time}</td>
                  <td className="px-4 py-3.5 text-muted-foreground">{e.room}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-3 mt-6">
        {[
          { title: "Exam Notifications", desc: "Official exam circulars", icon: FileText },
          { title: "Hall Ticket", desc: "Download your hall ticket", icon: FileText },
          { title: "Results", desc: "Check exam results", icon: FileText },
        ].map(({ title, desc, icon: Icon }) => (
          <button key={title} className="text-left rounded-2xl border border-border bg-card p-4 hover:shadow-sm transition-shadow">
            <Icon className="w-5 h-5 text-primary mb-2" />
            <div className="font-semibold text-sm">{title}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{desc}</div>
          </button>
        ))}
      </div>
    </div>
  );
}