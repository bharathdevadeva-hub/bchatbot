import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Clock, MapPin, BookOpen } from "lucide-react";
import sampleTimetable from "@/data/timetable.json";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function Timetable() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingSample, setUsingSample] = useState(false);
  const [loadError, setLoadError] = useState("");
  const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

  useEffect(() => {
    let active = true;
    base44.entities.TimetableClass.list()
      .then((records) => {
        if (!Array.isArray(records)) throw new Error("Timetable data has an unexpected format.");
        if (!active) return;
        const hasSavedClasses = records.length > 0;
        setClasses(hasSavedClasses ? records : sampleTimetable);
        setUsingSample(!hasSavedClasses);
      })
      .catch((error) => {
        console.error("Could not load timetable:", error);
        if (active) setLoadError("Could not load the saved timetable. Check your connection and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const todays = classes
    .filter((classItem) => classItem.day === todayName)
    .sort((a, b) => a.start_time.localeCompare(b.start_time));
  const scheduledDays = DAYS.filter((day) => classes.some((classItem) => classItem.day === day)).length;

  return (
    <div
      className="min-h-screen bg-background px-4 py-7 text-foreground md:px-8 md:py-9"
      style={{ backgroundImage: "radial-gradient(ellipse at top right, rgba(185, 137, 54, 0.13), transparent 32rem)" }}
    >
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">
              <CalendarDays className="h-4 w-4" /> Class planner
            </div>
            <h1 className="m-0 text-3xl font-bold leading-tight text-foreground md:text-4xl">Weekly timetable</h1>
            <p className="mt-2 text-sm text-muted-foreground">Your classes, rooms, and times for the week.</p>
            {usingSample && (
              <p role="status" className="mt-2 text-sm font-medium text-amber-500">
                Demo schedule: these sample classes are not an official timetable.
              </p>
            )}
          </div>
          <div className="flex items-center gap-3 self-start rounded-xl border border-border bg-card px-4 py-3 sm:self-auto">
            <BookOpen className="h-5 w-5 text-primary" />
            <div>
              <p className="m-0 text-sm font-semibold text-foreground">
                {classes.length} {classes.length === 1 ? "class" : "classes"} this week
              </p>
              <p className="m-0 mt-0.5 text-xs text-muted-foreground">Across {scheduledDays} {scheduledDays === 1 ? "day" : "days"}</p>
            </div>
          </div>
        </header>

        {loadError && <p role="alert" className="mb-5 text-sm text-destructive">{loadError}</p>}

        <section className="mb-8 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/30 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">Today</p>
                <h2 className="m-0 mt-0.5 text-lg font-semibold text-foreground">{todayName}</h2>
              </div>
            </div>
            <span className="rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {todays.length} {todays.length === 1 ? "class" : "classes"}
            </span>
          </div>
        {loading ? (
          <div className="space-y-3 p-5" aria-label="Loading today's classes">
            <div className="h-12 animate-pulse rounded-lg bg-muted" />
            <div className="h-12 animate-pulse rounded-lg bg-muted" />
          </div>
        ) : todays.length === 0 ? (
          <div className="flex items-center gap-4 px-5 py-7 sm:px-7">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <p className="m-0 font-semibold text-foreground">No classes scheduled today</p>
              <p className="m-0 mt-1 text-sm text-muted-foreground">Your day is clear. Check the weekly schedule below.</p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border px-5 sm:px-7">
            {todays.map((classItem) => (
              <div key={classItem.id} className="flex items-center gap-4 py-4">
                <div className="h-10 w-1 shrink-0 rounded-full bg-primary" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate font-semibold text-foreground">{classItem.subject}</p>
                  <p className="m-0 mt-1 truncate text-sm text-muted-foreground">{classItem.faculty}</p>
                </div>
                <div className="text-right">
                  <p className="m-0 whitespace-nowrap text-sm font-semibold text-primary">
                    {classItem.start_time} - {classItem.end_time}
                  </p>
                  <p className="m-0 mt-1 flex items-center justify-end gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3" /> {classItem.room}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
        </section>

        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-primary">The full week</p>
            <h2 className="m-0 mt-1 text-xl font-semibold text-foreground">Classes by day</h2>
          </div>
          <p className="m-0 hidden text-xs text-muted-foreground sm:block">Times are shown in your local schedule</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DAYS.map((day) => {
          const dayClasses = classes
            .filter((classItem) => classItem.day === day)
            .sort((a, b) => a.start_time.localeCompare(b.start_time));
          const isToday = day === todayName;

          return (
            <article
              key={day}
              className={`rounded-xl border p-4 ${
                isToday ? "border-primary/45 bg-accent" : "border-border bg-card"
              }`}
            >
              <div className="mb-3 flex items-center justify-between border-b border-border pb-3">
                <h3 className="m-0 text-sm font-semibold text-foreground">{day}</h3>
                {isToday ? (
                  <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-primary">Today</span>
                ) : (
                  <span className="text-xs text-muted-foreground">{dayClasses.length} {dayClasses.length === 1 ? "class" : "classes"}</span>
                )}
              </div>
              <div className="divide-y divide-border">
                {dayClasses.length === 0 ? (
                  <p className="m-0 py-2 text-sm text-muted-foreground">{day === "Sunday" ? "Rest day" : "No classes scheduled"}</p>
                ) : (
                  dayClasses.map((classItem) => (
                    <div key={classItem.id} className="py-2.5 first:pt-0 last:pb-0">
                      <p className="m-0 truncate text-sm font-medium text-foreground">{classItem.subject}</p>
                      <p className="m-0 mt-1 truncate text-xs text-muted-foreground">{classItem.faculty}</p>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span className="flex min-w-0 items-center gap-1 truncate"><MapPin className="h-3 w-3 shrink-0 text-primary" />{classItem.room}</span>
                        <span className="shrink-0 font-medium text-primary">{classItem.start_time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </article>
          );
        })}
        </div>
      </div>
    </div>
  );
}