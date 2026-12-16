import React from "react";
import { Skeleton, SkeletonCards, SkeletonList } from "@/components/ui/Skeleton";

export default function TenantAppLoading() {
  return (
    <div className="space-y-6 animate-fade-in" aria-busy="true" aria-label="Memuat halaman...">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56 rounded-xl" />
        <Skeleton className="h-4 w-80 max-w-full rounded-lg" />
      </div>
      <SkeletonCards count={3} />
      <SkeletonList rows={4} />
    </div>
  );
}
