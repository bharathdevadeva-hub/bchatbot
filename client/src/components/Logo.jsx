import React from "react";

export default function Logo({ size = 36, withText = true, className = "" }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className="relative flex items-center justify-center rounded-xl gradient-ai shrink-0"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 64 64" fill="none" style={{ width: size * 0.62, height: size * 0.62 }}>
          <path d="M32 16L48 24L32 32L16 24L32 16Z" fill="white" />
          <path d="M22 28V36C22 36 26 40 32 40C38 40 42 36 42 36V28" stroke="white" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <circle cx="48" cy="24" r="3" fill="white" />
          <circle cx="16" cy="24" r="3" fill="white" />
          <circle cx="32" cy="40" r="2.5" fill="white" />
        </svg>
      </div>
      {withText && (
        <div className="leading-none">
          <span className="font-display font-extrabold tracking-tight text-[1.15rem] text-foreground">
            Campus<span className="text-primary">AI</span>
          </span>
        </div>
      )}
    </div>
  );
}
