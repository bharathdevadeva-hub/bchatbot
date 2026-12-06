import React from "react";

/**
 * @typedef {Object} PageHeaderProps
 * @property {React.ComponentType<{ className?: string }>|null} [icon]
 * @property {string} title
 * @property {string} [subtitle]
 * @property {React.ReactNode} [action]
 */

/**
 * @param {PageHeaderProps} props
 */
export default function PageHeader({ icon: Icon, title, subtitle, action = null }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="w-11 h-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="text-muted-foreground text-sm mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
