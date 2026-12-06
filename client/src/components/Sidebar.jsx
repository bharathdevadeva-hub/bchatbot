import { useState } from "react";
import { NavLink } from "react-router-dom";
import Logo from "./Logo";
import {
  LayoutDashboard, MessageSquare, BookOpen, Megaphone, CalendarDays,
  ClipboardList, Wallet, GraduationCap, Building2, FileText, Star,
  Settings, PanelLeftClose, PanelLeft, Bell, LogOut, ChevronRight
} from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/chat", label: "AI Chat", icon: MessageSquare },
  { to: "/academics", label: "Academics", icon: BookOpen },
  { to: "/notices", label: "Notices", icon: Megaphone },
  { to: "/timetable", label: "Timetable", icon: CalendarDays },
  { to: "/exams", label: "Exams", icon: ClipboardList },
  { to: "/fees", label: "Fees", icon: Wallet },
  { to: "/placements", label: "Placements", icon: GraduationCap },
  { to: "/campus", label: "Campus", icon: Building2 },
  { to: "/documents", label: "Documents", icon: FileText },
  { to: "/saved", label: "Saved Answers", icon: Star },
  { to: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ onNavigate = () => {}, user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);

  const toggle = () => setCollapsed((value) => !value);
  const userName = user?.name || "Student";

  return (
    <aside className={`hidden md:flex flex-col h-screen sticky top-0 bg-card border-r border-border transition-all duration-300 ${collapsed ? "w-[76px]" : "w-[248px]"}`}>
      <div className={`flex items-center h-16 px-4 border-b border-border ${collapsed ? "justify-center" : "justify-between"}`}>
        {collapsed ? <Logo size={34} withText={false} /> : <Logo size={34} />}
        {!collapsed && (
          <button onClick={toggle} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground" aria-label="Collapse sidebar">
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>
      {collapsed && (
        <button onClick={toggle} className="mx-auto mt-2 p-1.5 rounded-lg hover:bg-muted text-muted-foreground" aria-label="Expand sidebar">
          <PanelLeft className="w-4 h-4" />
        </button>
      )}

      <nav className="flex-1 overflow-y-auto scrollbar-thin px-3 py-3 space-y-1">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === "/dashboard"} onClick={onNavigate} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"} ${collapsed ? "justify-center" : ""}`} title={collapsed ? label : undefined}>
            <Icon className="w-[18px] h-[18px] shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {!collapsed && <ChevronRight className="w-3.5 h-3.5 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-border p-3 space-y-1">
        <NavLink to="/notifications" onClick={onNavigate} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"} ${collapsed ? "justify-center" : ""}`}>
          <Bell className="w-[18px] h-[18px]" />
          {!collapsed && <span>Notifications</span>}
        </NavLink>
        <NavLink to="/profile" onClick={onNavigate} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"} ${collapsed ? "justify-center" : ""}`}>
          <div className="w-[18px] h-[18px] rounded-full gradient-ai shrink-0 flex items-center justify-center text-[9px] font-bold text-white">{userName.charAt(0).toUpperCase()}</div>
          {!collapsed && <div className="min-w-0"><div className="truncate text-foreground">{userName}</div><div className="text-[11px] text-muted-foreground capitalize">{user?.role || "student"}</div></div>}
        </NavLink>
        <button onClick={onLogout} className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all ${collapsed ? "justify-center" : ""}`}>
          <LogOut className="w-[18px] h-[18px]" />
          {!collapsed && <span>Sign out</span>}
        </button>
      </div>
    </aside>
  );
}
