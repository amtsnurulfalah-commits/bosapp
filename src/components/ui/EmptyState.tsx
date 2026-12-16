import React from "react";
import { IconDocument } from "./Icons";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export function EmptyState({ title, description, icon, action }: EmptyStateProps) {
  return (
    <div className="bg-white/95 border border-dashed border-neutral-300 rounded-2xl p-10 text-center flex flex-col items-center justify-center animate-fade-in">
      <div className="w-14 h-14 rounded-2xl bg-primary-light text-primary flex items-center justify-center mb-4">
        {icon ?? <IconDocument className="w-7 h-7" />}
      </div>
      <h3 className="text-base font-semibold text-neutral-900">{title}</h3>
      {description && (
        <p className="mt-1.5 text-sm text-neutral-500 max-w-md">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
