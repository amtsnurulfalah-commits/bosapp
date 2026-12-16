import React from "react";
import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { DOCUMENT_TYPE_META } from "@/lib/documents/types";
import type { RelatedDocumentsResult } from "@/lib/documents/related";
import { formatDateID } from "@/lib/format/date";

export interface RelatedPanelProps {
  related: RelatedDocumentsResult;
  timezone: string;
}

export function RelatedPanel({ related, timezone }: RelatedPanelProps) {
  return (
    <div className="no-print space-y-4">
      {/* Khusus Surat Persetujuan Pemesanan: Dokumen Acuan */}
      {related.referenceDoc && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-semibold text-neutral-900">Dokumen Acuan</h2>
          </CardHeader>
          <CardBody>
            {related.referenceDoc.found && related.referenceDoc.doc ? (
              <div className="flex items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-neutral-900">
                    {DOCUMENT_TYPE_META[related.referenceDoc.doc.type].label}
                  </p>
                  <p className="text-xs text-neutral-500 font-mono">
                    {related.referenceDoc.doc.documentNumber} &middot;{" "}
                    {formatDateID(related.referenceDoc.doc.date, timezone)}
                  </p>
                </div>
                <Link
                  href={`/app/dokumen/${related.referenceDoc.doc.type}/${related.referenceDoc.doc.id}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-light text-primary-700 hover:bg-primary-100"
                >
                  Lihat
                </Link>
              </div>
            ) : (
              <p className="text-xs text-warning-700 bg-warning-light px-3.5 py-2.5 rounded-xl">
                Nomor acuan manual{" "}
                <strong className="font-mono">{related.referenceDoc.manualNumber}</strong>{" "}
                — tidak ditemukan di sistem.
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {/* Dokumen Terkait / Turunan */}
      <Card>
        <CardHeader>
          <h2 className="text-sm font-semibold text-neutral-900">
            Dokumen Terkait ({related.relatedDocs.length})
          </h2>
        </CardHeader>
        <CardBody>
          {related.relatedDocs.length === 0 ? (
            <p className="text-xs text-neutral-500">
              Belum ada dokumen lain yang menautkan dokumen ini.
            </p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {related.relatedDocs.map((item) => (
                <li
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-neutral-900 truncate">
                      {DOCUMENT_TYPE_META[item.type].label}
                    </p>
                    <p className="text-xs text-neutral-500 font-mono">
                      {item.documentNumber} &middot; {formatDateID(item.date, timezone)}
                    </p>
                  </div>
                  <Link
                    href={`/app/dokumen/${item.type}/${item.id}`}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-light text-primary-700 hover:bg-primary-100 shrink-0"
                  >
                    Lihat
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
