import React from "react";
import { Skeleton, SkeletonList } from "@/components/ui/Skeleton";

export default function DocumentListLoading() {
  return (
    <div className="space-y-6 animate-fade-in" aria-busy="true" aria-label="Memuat daftar dokumen...">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 rounded-xl" />
          <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
        </div>
        <Skeleton className="h-10 w-32 rounded-xl" />
      </div>

      <div className="bg-white border border-neutral-200/80 rounded-2xl p-4 flex flex-wrap gap-3">
        <Skeleton className="h-10 flex-1 min-w-[200px] rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
        <Skeleton className="h-10 w-36 rounded-xl" />
        <Skeleton className="h-10 w-24 rounded-xl" />
      </div>

      <SkeletonList rows={6} />
    </div>
  );
}
