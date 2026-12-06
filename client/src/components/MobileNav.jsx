import React from "react";
import { NavLink } from "react-router-dom";
import { Home, MessageSquare, Megaphone, CalendarDays, User } from "lucide-react";

const ITEMS = [
  { to: "/", label: "Home", icon: Home },
  { to: "/notices", label: "Notices", icon: Megaphone },
  { to: "/chat", label: "Chat", icon: MessageSquare, center: true },
  { to: "/timetable", label: "Timetable", icon: CalendarDays },
  { to: "/profile", label: "Profile", icon: User },
];

export default function MobileNav() {
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/90 backdrop-blur-lg border-t border-border">
      <div className="flex items-end justify-around h-16 px-2">
        {ITEMS.map(({ to, label, icon: Icon, center }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[10px] font-medium transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground"
              }`
            }
          >
            {center ? (
              <div className="w-12 h-12 -mt-4 rounded-2xl gradient-ai flex items-center justify-center shadow-lg shadow-primary/30">
                <Icon className="w-5 h-5 text-white" />
              </div>
            ) : (
              <Icon className="w-5 h-5" />
            )}
            {!center && <span>{label}</span>}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
