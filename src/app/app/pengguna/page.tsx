import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { requireTenantSession } from "@/lib/session";
import {
  listTenantInvitations,
  listTenantMemberships,
} from "@/lib/db/repositories/tenant";
import { getSchoolAccountUsage } from "@/lib/users/invitations";
import { MembersTable } from "@/components/users/MembersTable";
import { InvitationsTable } from "@/components/users/InvitationsTable";
import { InviteDialog } from "@/components/users/InviteDialog";

export const metadata: Metadata = {
  title: "Pengguna",
};

export default async function PenggunaPage() {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    redirect("/app/dashboard");
  }

  const [members, invitations, usage] = await Promise.all([
    listTenantMemberships(ctx.user.id, ctx.schoolId),
    listTenantInvitations(ctx.user.id, ctx.schoolId),
    getSchoolAccountUsage(ctx.schoolId),
  ]);

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Manajemen Pengguna</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Slot akun paket terpakai:{" "}
            <strong className="text-neutral-800 tabular-nums">
              {usage.usedSlots} / {usage.accountLimit}
            </strong>{" "}
            (Anggota aktif + nonaktif + undangan menunggu).
          </p>
        </div>
        <InviteDialog
          remainingSlots={usage.remainingSlots}
          accountLimit={usage.accountLimit}
        />
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Daftar Anggota ({members.length})
          </h2>
        </CardHeader>
        <CardBody className="p-0">
          <MembersTable members={members} currentUserId={ctx.user.id} />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base font-semibold text-neutral-900">
            Undangan ({invitations.length})
          </h2>
        </CardHeader>
        <CardBody className="p-0">
          <InvitationsTable invitations={invitations} />
        </CardBody>
      </Card>
    </div>
  );
}
