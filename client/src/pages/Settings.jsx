import { useEffect, useState } from "react";
import { Bell, Globe, Lock, Mic, MoonStar, Settings2, Sparkles, SunMedium } from "lucide-react";

const LANGUAGES = ["English", "Telugu", "Hindi"];

function SettingsSection({ icon: Icon, title, children }) {
  return (
    <section className="border-b border-border py-6">
      <div className="mb-2 flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="m-0 text-lg font-semibold text-foreground">{title}</h2>
      </div>
      <div className="pl-0 sm:pl-12">{children}</div>
    </section>
  );
}

function ToggleRow({ icon: Icon, title, description, enabled, onToggle }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border/70 py-4">
      <div className="flex min-w-0 items-center gap-3">
        <Icon className="h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <div className="font-medium text-foreground">{title}</div>
          <div className="text-sm text-muted-foreground">{description}</div>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label={`Toggle ${title.toLowerCase()}`}
        onClick={onToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${enabled ? "bg-primary" : "bg-muted"}`}
      >
        <span className={`inline-block h-4 w-4 rounded-full bg-[#f8f5ee] shadow-sm transition-transform ${enabled ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );
}

export default function Settings() {
  const [language, setLanguage] = useState("English");
  const [voiceResponse, setVoiceResponse] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState(true);
  const [examNotifications, setExamNotifications] = useState(true);
  const [collegeNotices, setCollegeNotices] = useState(true);
  const [placementDrives, setPlacementDrives] = useState(true);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("campusai-theme");
    return saved ? saved === "dark" : true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    document.documentElement.classList.toggle("light", !darkMode);
    localStorage.setItem("campusai-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 text-foreground md:px-8 md:py-8">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <Settings2 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="m-0 font-display text-2xl font-bold text-foreground md:text-3xl">Settings</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage your preferences</p>
        </div>
      </div>

      <div>
        <SettingsSection icon={Sparkles} title="AI preferences">
          <ToggleRow icon={Mic} title="Voice response" description="Listen to AI answers aloud" enabled={voiceResponse} onToggle={() => setVoiceResponse((value) => !value)} />
          <ToggleRow icon={Sparkles} title="AI suggestions" description="Show suggested questions in chat" enabled={aiSuggestions} onToggle={() => setAiSuggestions((value) => !value)} />
        </SettingsSection>

        <SettingsSection icon={darkMode ? MoonStar : SunMedium} title="Appearance">
          <ToggleRow
            icon={darkMode ? MoonStar : SunMedium}
            title="Dark theme"
            description="Use the charcoal and amber color scheme"
            enabled={darkMode}
            onToggle={() => setDarkMode((value) => !value)}
          />
        </SettingsSection>

        <SettingsSection icon={Globe} title="Language">
          <div className="inline-flex max-w-full rounded-lg border border-border bg-muted p-1">
            {LANGUAGES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setLanguage(item)}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  language === item
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </SettingsSection>

        <SettingsSection icon={Bell} title="Notifications">
          <ToggleRow icon={Bell} title="Exam notifications" description="Exam schedules and updates" enabled={examNotifications} onToggle={() => setExamNotifications((value) => !value)} />
          <ToggleRow icon={Bell} title="College notices" description="Announcements and circulars" enabled={collegeNotices} onToggle={() => setCollegeNotices((value) => !value)} />
          <ToggleRow icon={Bell} title="Placement drives" description="New company drives" enabled={placementDrives} onToggle={() => setPlacementDrives((value) => !value)} />
        </SettingsSection>

        <SettingsSection icon={Lock} title="Security &amp; privacy">
          <div className="flex items-center justify-between gap-4 border-t border-border/70 py-4">
            <div>
              <div className="font-medium text-foreground">Change password</div>
              <div className="text-sm text-muted-foreground">Update your account password</div>
            </div>
            <button type="button" className="font-semibold text-primary transition-colors hover:text-accent-foreground">Change</button>
          </div>
        </SettingsSection>
      </div>
    </div>
  );
}
