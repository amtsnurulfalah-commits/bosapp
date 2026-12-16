import { NextResponse } from "next/server";
import { getServerSession, checkIsSuperAdmin } from "@/lib/session";
import { resolvePostLoginMembership } from "@/lib/users/on-login";
import { withPlatformTx } from "@/lib/db/platform";
import { buildInvoicePdfPath, downloadFromStorage } from "@/lib/storage";
import { buildInvoicePdfBuffer } from "@/lib/invoices/pdf";

export async function GET(
  _request: Request,
  context: { params: Promise<{ submissionId: string }> }
) {
  const { submissionId } = await context.params;
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
  let allowedSchoolId: string | null = null;

  if (!isAdmin) {
    const res = await resolvePostLoginMembership(session.user.id, session.user.email);
    if (res.kind !== "member" || res.membership.role !== "school_admin") {
      return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
    }
    allowedSchoolId = res.membership.schoolId;
  }

  const row = await withPlatformTx(async (tx) => {
    const { rows } = await tx.query<{
      id: string;
      school_id: string;
      school_name: string;
      timezone: string;
      kind: "package" | "topup" | "quota_addon";
      status: string;
      invoice_number: string;
      base_price_idr: string;
      discount_amount_idr: string;
      saldo_topup_used_idr: string;
      saldo_unique_used_idr: string;
      fee_amount_idr: string;
      unique_code_idr: number;
      total_due_idr: string;
      payment_method: "transfer" | "qris" | null;
      valid_until: Date;
      plan_name: string | null;
      topup_amount_idr: string | null;
      addon_single_qty: number;
      addon_package_qty: number;
    }>(
      ["payment_submissions", "schools", "plans"],
      `select ps.*, s.name as school_name, s.timezone, p.name as plan_name
       from payment_submissions ps
       join schools s on s.id = ps.school_id
       left join plans p on p.id = ps.plan_id
       where ps.id = $1
       limit 1`,
      [submissionId]
    );
    return rows[0] ?? null;
  });

  if (!row || (allowedSchoolId && row.school_id !== allowedSchoolId)) {
    return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
  }

  const pdfPath = buildInvoicePdfPath(row.school_id, row.invoice_number);
  let pdfBuffer = await downloadFromStorage(pdfPath);

  if (!pdfBuffer) {
    const itemDesc =
      row.kind === "package"
        ? row.plan_name || "Paket Langganan BOSAPP"
        : row.kind === "topup"
          ? `Topup Saldo Rp${Number(row.topup_amount_idr ?? 0).toLocaleString("id-ID")}`
          : `Add-on Kuota (${row.addon_single_qty} tunggal, ${row.addon_package_qty} paket)`;

    pdfBuffer = buildInvoicePdfBuffer({
      invoiceNumber: row.invoice_number,
      kind: row.kind,
      schoolName: row.school_name,
      itemDescription: itemDesc,
      basePriceIdr: Number(row.base_price_idr),
      discountAmountIdr: Number(row.discount_amount_idr),
      saldoTopupUsedIdr: Number(row.saldo_topup_used_idr),
      saldoUniqueUsedIdr: Number(row.saldo_unique_used_idr),
      feeAmountIdr: Number(row.fee_amount_idr),
      uniqueCodeIdr: row.unique_code_idr,
      totalDueIdr: Number(row.total_due_idr),
      paymentMethod: row.payment_method,
      validUntil: new Date(row.valid_until),
      timezone: row.timezone,
      statusLabel:
        row.status === "approved"
          ? "LUNAS / DISETUJUI"
          : row.status === "rejected"
            ? "DITOLAK"
            : row.status === "cancelled"
              ? "DIBATALKAN"
              : "MENUNGGU VERIFIKASI",
    });
  }

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${row.invoice_number}.pdf"`,
    },
  });
}
