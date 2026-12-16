import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  platformSettings: "platform-settings",
  adminOverviewStats: "admin-overview-stats",
  plans: "platform-plans",
  bankAccounts: "platform-bank-accounts",
  tenantSession: "tenant-session",
  userSession: (userId: string) => `user-session:${userId}`,
  schoolState: (schoolId: string) => `school-state:${schoolId}`,
} as const;

/**
 * Memanggil `revalidateTag` secara aman (tidak melempar galat saat dipanggil di luar
 * Next.js request context, misalnya pada pengujian unit Vitest).
 */
export function safeRevalidateTag(...tags: string[]): void {
  for (const tag of tags) {
    try {
      revalidateTag(tag);
    } catch {
      // Di luar Next.js runtime (mis. Vitest) — abaikan dengan aman
    }
  }
}
