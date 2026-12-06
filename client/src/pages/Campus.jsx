import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import PageHeader from "@/components/PageHeader";
import { Building2, MapPin, Clock, Phone, Sparkles } from "lucide-react";

export default function Campus() {
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    base44.entities.CampusLocation.list()
      .then(setLocations)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-4 md:px-8 py-6 md:py-8 max-w-5xl mx-auto">
      <PageHeader
        icon={Building2}
        title="Campus Information"
        subtitle="Find your way around campus"
        action={
          <button
            onClick={() => navigate("/chat?q=Where is the examination cell?")}
            className="inline-flex items-center gap-2 rounded-xl gradient-ai text-white text-sm font-medium px-4 py-2.5 shadow-sm"
          >
            <Sparkles className="w-4 h-4" /> Ask CampusAI
          </button>
        }
      />

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="h-40 rounded-2xl bg-muted animate-pulse" />)}</div>
      ) : locations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          <Building2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
          No campus locations listed yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {locations.map((loc) => (
            <div key={loc.id} className="rounded-2xl border border-border bg-card p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="font-semibold">{loc.name}</h3>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex items-start gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4 mt-0.5 shrink-0" /> {loc.location}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="w-4 h-4 shrink-0" /> {loc.hours}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-4 h-4 shrink-0" /> {loc.contact}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3 pt-3 border-t border-border">{loc.services}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}