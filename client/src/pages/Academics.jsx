import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { BookOpen, Users, GraduationCap, Calendar, FileText, Scale, ArrowRight } from "lucide-react";

const CARDS = [
  { label: "Departments", icon: BookOpen, to: "#departments" },
  { label: "Courses", icon: GraduationCap },
  { label: "Subjects", icon: FileText },
  { label: "Faculty", icon: Users },
  { label: "Academic Calendar", icon: Calendar },
  { label: "Regulations", icon: Scale },
];

export default function Academics() {
  const [depts, setDepts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.Department.list()
      .then(setDepts)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-5xl mx-auto">
      <PageHeader icon={BookOpen} title="Academics" subtitle="Departments, courses, faculty and academic calendar" />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-8">
        {CARDS.map(({ label, icon: Icon }) => (
          <button key={label} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:shadow-sm transition-shadow text-left">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Icon className="w-5 h-5" />
            </div>
            <span className="font-medium text-sm">{label}</span>
          </button>
        ))}
      </div>

      <h2 className="font-display font-bold text-lg mb-3">Departments</h2>
      {loading ? (
        <div className="grid sm:grid-cols-2 gap-3">{[0, 1].map((i) => <div key={i} className="h-40 rounded-2xl bg-muted animate-pulse" />)}</div>
      ) : depts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <BookOpen className="w-10 h-10 mx-auto mb-3 opacity-40" />
          No departments listed yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {depts.map((d) => (
            <div key={d.id} className="rounded-2xl border border-border bg-card p-5 hover:shadow-sm transition-shadow">
              <h3 className="font-semibold mb-1">{d.name}</h3>
              {d.description && <p className="text-sm text-muted-foreground mb-3">{d.description}</p>}
              <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                <span>HOD: <span className="text-foreground font-medium">{d.hod}</span></span>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {d.faculty_count} Faculty</span>
                <span className="flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5" /> {d.courses} Courses</span>
              </div>
              <button className="inline-flex items-center gap-1 text-sm text-primary font-medium hover:underline">
                Explore Department <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
