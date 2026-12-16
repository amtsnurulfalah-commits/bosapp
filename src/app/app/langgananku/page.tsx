import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireTenantSession } from "@/lib/session";
import { withPlatformTx } from "@/lib/db/platform";
import {
  getPlatformSettings,
  listBankAccounts,
  listPlans,
} from "@/lib/db/repositories/platform";
import { getPublicStorageUrl } from "@/lib/storage";
import { getSchoolQuotaState } from "@/lib/quota/state";
import {
  LangganankuClient,
  type BalanceTxSummary,
  type SubmissionSummary,
} from "./LangganankuClient";
import { QuotaAddonSection } from "./QuotaAddonSection";

export const metadata: Metadata = {
  title: "Langgananku",
};

export default async function LangganankuPage() {
  const ctx = await requireTenantSession();
  if (ctx.role !== "school_admin") {
    redirect("/app/dashboard");
  }

  const [plans, banks, settings, quotaState, billingData] = await Promise.all([
    listPlans({ onlyLanding: false }),
    listBankAccounts({ onlyActive: true }),
    getPlatformSettings(),
    getSchoolQuotaState(ctx.schoolId),
    withPlatformTx(async (tx) => {
      const { rows: balRows } = await tx.query<{
        topup_balance_idr: string;
        unique_code_balance_idr: string;
      }>(
        ["school_balances"],
        `select topup_balance_idr, unique_code_balance_idr from school_balances where school_id = $1`,
        [ctx.schoolId]
      );

      const { rows: subRows } = await tx.query<{
        id: string;
        kind: "package" | "topup" | "quota_addon";
        status: "pending_verification" | "approved" | "rejected" | "cancelled";
        invoice_number: string;
        total_due_idr: string;
        fee_amount_idr: string;
        unique_code_idr: number;
        payment_method: "transfer" | "qris" | null;
        proof_path: string | null;
        rejection_reason: string | null;
        created_at: Date;
      }>(
        ["payment_submissions"],
        `select id, kind, status, invoice_number, total_due_idr, fee_amount_idr,
                unique_code_idr, payment_method, proof_path, rejection_reason, created_at
         from payment_submissions
         where school_id = $1
         order by created_at desc
         limit 30`,
        [ctx.schoolId]
      );

      const { rows: txRows } = await tx.query<{
        id: string;
        balance_type: "topup" | "unique_code";
        direction: "in" | "out";
        amount_idr: string;
        kind: string;
        note: string;
        created_at: Date;
      }>(
        ["balance_transactions"],
        `select id, balance_type, direction, amount_idr, kind, note, created_at
         from balance_transactions
         where school_id = $1
         order by created_at desc
         limit 40`,
        [ctx.schoolId]
      );

      const { rows: paidSubRows } = await tx.query<{ cnt: string }>(
        ["subscriptions"],
        `select count(*)::text as cnt from subscriptions where school_id = $1 and source <> 'trial'`,
        [ctx.schoolId]
      );

      return {
        topupBalanceIdr: Number(balRows[0]?.topup_balance_idr ?? 0),
        uniqueBalanceIdr: Number(balRows[0]?.unique_code_balance_idr ?? 0),
        isRenewalEligible: Number(paidSubRows[0]?.cnt ?? 0) > 0,
        submissions: subRows.map<SubmissionSummary>((r) => ({
          id: r.id,
          kind: r.kind,
          status: r.status,
          invoiceNumber: r.invoice_number,
          totalDueIdr: Number(r.total_due_idr),
          feeAmountIdr: Number(r.fee_amount_idr),
          uniqueCodeIdr: r.unique_code_idr,
          paymentMethod: r.payment_method,
          proofPath: r.proof_path,
          rejectionReason: r.rejection_reason,
          createdAt: new Date(r.created_at).toISOString(),
        })),
        balanceTxs: txRows.map<BalanceTxSummary>((r) => ({
          id: r.id,
          balanceType: r.balance_type,
          direction: r.direction,
          amountIdr: Number(r.amount_idr),
          kind: r.kind,
          note: r.note,
          createdAt: new Date(r.created_at).toISOString(),
        })),
      };
    }),
  ]);

  return (
    <div className="space-y-6 animate-slide-up">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Langgananku</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Kelola paket langganan, topup saldo, bukti pembayaran, dan unduhan invoice PDF.
        </p>
      </div>

      <QuotaAddonSection
        tenantStatus={ctx.tenantState?.status ?? "expired"}
        planRemainingSingle={quotaState?.planRemainingSingle ?? 0}
        planRemainingPackage={quotaState?.planRemainingPackage ?? 0}
        addonRemainingSingle={quotaState?.addonRemainingSingle ?? 0}
        addonRemainingPackage={quotaState?.addonRemainingPackage ?? 0}
        priceSingleIdr={settings?.addonPriceSingleIdr ?? 1000}
        pricePackageIdr={settings?.addonPricePackageIdr ?? 1500}
        feeConfig={{
          feeFixedIdr: settings?.feeFixedIdr ?? 2500,
          feePercent: settings?.feePercent ?? 1.5,
        }}
        banks={banks}
        topupBalanceIdr={billingData.topupBalanceIdr}
        uniqueBalanceIdr={billingData.uniqueBalanceIdr}
      />

      <LangganankuClient
        plans={plans}
        banks={banks}
        feeConfig={{
          feeFixedIdr: settings?.feeFixedIdr ?? 2500,
          feePercent: settings?.feePercent ?? 1.5,
        }}
        qrisUrl={getPublicStorageUrl(settings?.qrisImagePath)}
        topupBalanceIdr={billingData.topupBalanceIdr}
        uniqueBalanceIdr={billingData.uniqueBalanceIdr}
        isRenewalEligible={billingData.isRenewalEligible}
        submissions={billingData.submissions}
        balanceTxs={billingData.balanceTxs}
        timezone={ctx.timezone}
      />
    </div>
  );
}
