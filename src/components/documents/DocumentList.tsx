"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/components/ui/toast-host";
import { DOCUMENT_TYPE_META, type DocumentType } from "@/lib/documents/types";
import { FORM_SPECS } from "@/lib/documents/form-specs";
import type { DocumentListResult, DocumentRecord } from "@/lib/documents/queries";
import type { WorkflowStageStatus } from "@/lib/documents/related";
import { formatDateID } from "@/lib/format/date";
import { formatRupiah } from "@/lib/format/idr";
import { deleteDocumentAction } from "@/app/app/dokumen/[type]/actions";

export interface DocumentListProps {
  type: DocumentType;
  result: DocumentListResult;
  timezone: string;
  canDelete: boolean;
  isReadOnly: boolean;
  initialSearch: string;
  initialDateFrom: string;
  initialDateTo: string;
  workflowStatusMap?: Record<string, WorkflowStageStatus[]>;
}

function getSyncBadgeLabel(doc: DocumentRecord): string | null {
  const hasLinkedId = Boolean(
    doc.refPoId ||
      doc.refOfferId ||
      doc.refRequestId ||
      doc.refBaknhId ||
      doc.refRevisiId ||
      doc.refApprovalId ||
      doc.refInvoiceId ||
      doc.refHandoverId ||
      doc.refReceiptId
  );
  if (hasLinkedId) return "Tersinkron";
  const d = doc.data as Record<string, unknown>;
  const manual =
    d.refPoNumberManual ||
    d.refOfferNumberManual ||
    d.refBaknhNumberManual ||
    d.refApprovalNumberManual ||
    d.refReceiptNumberManual;
  return typeof manual === "string" && manual.trim() ? manual.trim() : null;
}

function getThirdColumnValue(doc: DocumentRecord, kind: "supplier" | "amount" | "activity"): string {
  if (kind === "amount") {
    const amount = doc.totals?.grandTotal ?? ("amount" in doc.data ? doc.data.amount : 0);
    return formatRupiah(amount, { withSpace: true });
  }
  if (kind === "activity") {
    return "activityName" in doc.data ? doc.data.activityName : "-";
  }
  if ("supplierName" in doc.data) return doc.data.supplierName;
  if ("vendorName" in doc.data) return doc.data.vendorName;
  return "-";
}

export function DocumentList({
  type,
  result,
  timezone,
  canDelete,
  isReadOnly,
  initialSearch,
  initialDateFrom,
  initialDateTo,
  workflowStatusMap,
}: DocumentListProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const meta = DOCUMENT_TYPE_META[type];
  const spec = FORM_SPECS[type];

  const [search, setSearch] = useState(initialSearch);
  const [dateFrom, setDateFrom] = useState(initialDateFrom);
  const [dateTo, setDateTo] = useState(initialDateTo);
  const [deleteTarget, setDeleteTarget] = useState<DocumentRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [isFiltering, startFilterTransition] = useTransition();

  const buildUrl = (page: number) => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (dateFrom) params.set("dari", dateFrom);
    if (dateTo) params.set("sampai", dateTo);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return `/app/dokumen/${type}${qs ? `?${qs}` : ""}`;
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    window.dispatchEvent(new Event("bosapp:nav-start"));
    startFilterTransition(() => {
      router.push(buildUrl(1));
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteDocumentAction(type, deleteTarget.id);
      if (!res.ok) {
        showToast(res.error.message, "error");
        return;
      }
      void queryClient.invalidateQueries({ queryKey: ["documents", type] });
      showToast(`Dokumen ${deleteTarget.documentNumber} berhasil dihapus.`, "success");
      setDeleteTarget(null);
    } catch {
      showToast("Gagal menghapus dokumen.", "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Bar pencarian & filter tanggal */}
      <form
        onSubmit={handleFilterSubmit}
        className="bg-white/95 border border-neutral-200/80 rounded-2xl p-4 shadow-card grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
      >
        <div className="sm:col-span-5">
          <label htmlFor="doc-search" className="block text-xs font-medium text-neutral-600 mb-1">
            Cari Nomor / Pemasok / Isi
          </label>
          <input
            id="doc-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ketik kata kunci..."
            className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
        <div className="sm:col-span-3">
          <label htmlFor="doc-from" className="block text-xs font-medium text-neutral-600 mb-1">
            Dari Tanggal
          </label>
          <input
            id="doc-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="doc-to" className="block text-xs font-medium text-neutral-600 mb-1">
            Sampai
          </label>
          <input
            id="doc-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white"
          />
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <Button type="submit" variant="secondary" fullWidth loading={isFiltering}>
            Filter
          </Button>
        </div>
      </form>

      {result.items.length === 0 ? (
        <EmptyState
          title={`Belum ada ${meta.label}`}
          description="Mulai buat dokumen baru untuk mencatat pengadaan dana BOS sekolah Anda."
          action={
            !isReadOnly ? (
              <Link
                href={`/app/dokumen/${type}/baru`}
                className="btn-primary-grad inline-flex items-center px-5 py-2.5 text-sm font-semibold text-white rounded-xl"
              >
                + Buat {meta.shortLabel}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Tabel Desktop */}
          <Card className="hidden md:block overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-neutral-50 border-b border-neutral-200 text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  <tr>
                    <th className="px-4 py-3">Nomor Dokumen</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">{spec.thirdColumnLabel}</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {result.items.map((doc) => {
                    const syncLabel = getSyncBadgeLabel(doc);
                    const chips = workflowStatusMap?.[doc.id];
                    return (
                    <tr key={doc.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold text-neutral-900">
                          {doc.documentNumber}
                        </p>
                        {syncLabel && (
                          <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-info-light text-info-700">
                            &#8644; {syncLabel}
                          </span>
                        )}
                        {chips && chips.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {chips.map((c) => (
                              <span
                                key={c.type}
                                className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  c.docId
                                    ? "bg-success-light text-success-700"
                                    : "bg-neutral-100 text-neutral-500"
                                }`}
                              >
                                {c.docId ? "✓" : "–"} {c.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-neutral-600 whitespace-nowrap">
                        {formatDateID(doc.date, timezone)}
                      </td>
                      <td className="px-4 py-3 text-neutral-800 font-medium">
                        {getThirdColumnValue(doc, spec.thirdColumnKind)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        <Link
                          href={`/app/dokumen/${type}/${doc.id}`}
                          className="inline-flex px-2.5 py-1.5 text-xs font-medium rounded-lg text-primary-700 bg-primary-light hover:bg-primary-100"
                        >
                          Lihat
                        </Link>
                        {!isReadOnly && (
                          <Link
                            href={`/app/dokumen/${type}/${doc.id}/sunting`}
                            className="inline-flex px-2.5 py-1.5 text-xs font-medium rounded-lg text-neutral-700 bg-neutral-100 hover:bg-neutral-200"
                          >
                            Edit
                          </Link>
                        )}
                        {canDelete && !isReadOnly && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            className="inline-flex px-2.5 py-1.5 text-xs font-medium rounded-lg text-error bg-error-light/70 hover:bg-error-light"
                          >
                            Hapus
                          </button>
                        )}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Kartu Mobile */}
          <div className="md:hidden space-y-3">
            {result.items.map((doc) => (
              <Card key={doc.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-mono text-xs font-bold text-neutral-900 break-all">
                    {doc.documentNumber}
                  </p>
                  <span className="text-xs text-neutral-500 shrink-0">
                    {formatDateID(doc.date, timezone)}
                  </span>
                </div>
                <p className="text-sm font-medium text-neutral-800">
                  {getThirdColumnValue(doc, spec.thirdColumnKind)}
                </p>
                <div className="flex items-center gap-2 pt-2 border-t border-neutral-100">
                  <Link
                    href={`/app/dokumen/${type}/${doc.id}`}
                    className="flex-1 text-center py-2 text-xs font-semibold rounded-lg text-primary-700 bg-primary-light"
                  >
                    Lihat
                  </Link>
                  {!isReadOnly && (
                    <Link
                      href={`/app/dokumen/${type}/${doc.id}/sunting`}
                      className="flex-1 text-center py-2 text-xs font-semibold rounded-lg text-neutral-700 bg-neutral-100"
                    >
                      Edit
                    </Link>
                  )}
                  {canDelete && !isReadOnly && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="px-3 py-2 text-xs font-semibold rounded-lg text-error bg-error-light/70"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {/* Paginasi 20 baris */}
          {result.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-neutral-600 pt-2">
              <span>
                Halaman {result.page} dari {result.totalPages} ({result.total} dokumen)
              </span>
              <div className="flex items-center gap-2">
                {result.page > 1 && (
                  <Link
                    href={buildUrl(result.page - 1)}
                    className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 font-medium"
                  >
                    &larr; Sebelumnya
                  </Link>
                )}
                {result.page < result.totalPages && (
                  <Link
                    href={buildUrl(result.page + 1)}
                    className="px-3 py-1.5 rounded-lg border border-neutral-200 bg-white hover:bg-neutral-50 font-medium"
                  >
                    Berikutnya &rarr;
                  </Link>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        danger
        loading={deleting}
        title="Hapus dokumen ini?"
        message={`Dokumen ${deleteTarget?.documentNumber} akan dihapus permanen. Nomor dokumen tidak akan dipakai ulang oleh dokumen baru.`}
        confirmLabel="Ya, Hapus"
      />
    </div>
  );
}
