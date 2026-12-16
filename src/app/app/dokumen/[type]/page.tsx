import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenantSession } from "@/lib/session";
import {
  DOCUMENT_TYPE_META,
  isValidDocumentType,
} from "@/lib/documents/types";
import { listDocuments } from "@/lib/documents/queries";
import { getReferenceStatusMap } from "@/lib/documents/related";
import { DocumentList } from "@/components/documents/DocumentList";

export default async function DocumentListPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ q?: string; dari?: string; sampai?: string; page?: string }>;
}) {
  const { type } = await params;
  if (!isValidDocumentType(type)) {
    redirect("/app/dashboard");
  }

  const sp = await searchParams;
  const ctx = await requireTenantSession();
  const meta = DOCUMENT_TYPE_META[type];
  const page = Math.max(1, Number(sp.page) || 1);

  const result = await listDocuments(ctx.user.id, ctx.schoolId, type, {
    search: sp.q,
    dateFrom: sp.dari,
    dateTo: sp.sampai,
    page,
    pageSize: 20,
  });

  const isReadOnly = Boolean(ctx.tenantState?.isReadOnly);
  const workflowStatusMap =
    type === "SuratPesanan"
      ? await getReferenceStatusMap(
          ctx.user.id,
          ctx.schoolId,
          result.items.map((d) => d.id)
        )
      : undefined;

  return (
    <div className="space-y-6 animate-slide-up">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{meta.label}</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Kelola seluruh dokumen {meta.label.toLowerCase()} satuan pendidikan Anda.
          </p>
        </div>

        {!isReadOnly && (
          <Link
            href={`/app/dokumen/${type}/baru`}
            className="btn-primary-grad inline-flex items-center justify-center px-4 py-2.5 text-sm font-semibold text-white rounded-xl shrink-0"
          >
            + Buat Baru
          </Link>
        )}
      </div>

      <DocumentList
        type={type}
        result={result}
        timezone={ctx.timezone}
        canDelete={ctx.role === "school_admin"}
        isReadOnly={isReadOnly}
        initialSearch={sp.q ?? ""}
        initialDateFrom={sp.dari ?? ""}
        initialDateTo={sp.sampai ?? ""}
        workflowStatusMap={workflowStatusMap}
      />
    </div>
  );
}
