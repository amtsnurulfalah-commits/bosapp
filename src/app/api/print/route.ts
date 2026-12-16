import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "@/lib/session";
import { resolvePostLoginMembership } from "@/lib/users/on-login";
import { resolveTenantState } from "@/lib/tenant-state";
import { withPlatformTx } from "@/lib/db/platform";
import { evaluatePrintPermission } from "@/lib/print/package";

const printRequestSchema = z.object({
  kind: z.enum(["single", "package"]),
  documentId: z.string().uuid(),
});

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json(
      { ok: false, error: { code: "AUTH", message: "Sesi Anda telah berakhir, silakan masuk kembali." } },
      { status: 401 }
    );
  }

  const resolution = await resolvePostLoginMembership(
    session.user.id,
    session.user.email
  );
  if (resolution.kind !== "member") {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", message: "Akses cetak hanya untuk anggota sekolah aktif." } },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = printRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: { code: "VALIDATION", message: "Permintaan cetak tidak valid." } },
      { status: 400 }
    );
  }

  const { schoolId } = resolution.membership;
  const state = await resolveTenantState(schoolId);
  if (!state) {
    return NextResponse.json(
      { ok: false, error: { code: "NOT_FOUND", message: "Data sekolah tidak ditemukan." } },
      { status: 404 }
    );
  }

  const perm = evaluatePrintPermission(state, parsed.data.kind);
  if (!perm.allowed) {
    return NextResponse.json(
      { ok: false, error: { code: "FORBIDDEN", message: perm.reason || "Aksi cetak ditolak." } },
      { status: 403 }
    );
  }

  // Untuk status trial cetak tunggal: naikkan counter secara atomik & tolak cetak ke-4 [E25]
  if (state.status === "trial" && parsed.data.kind === "single") {
    const updatedCount = await withPlatformTx(async (tx) => {
      const { rows } = await tx.query<{ trial_print_count: number }>(
        ["schools"],
        `update schools
         set trial_print_count = trial_print_count + 1, updated_at = now()
         where id = $1 and trial_print_count < $2
         returning trial_print_count`,
        [schoolId, state.trialPrintLimit]
      );
      return rows[0]?.trial_print_count ?? null;
    });

    if (updatedCount === null) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: "FORBIDDEN",
            message: `Batas cetak trial (${state.trialPrintLimit} kali) telah habis. Buka menu Langgananku untuk mengaktifkan paket berbayar.`,
          },
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      data: {
        allowed: true,
        trialPrintCount: updatedCount,
        trialRemaining: Math.max(0, state.trialPrintLimit - updatedCount),
      },
    });
  }

  return NextResponse.json({
    ok: true,
    data: { allowed: true },
  });
}
