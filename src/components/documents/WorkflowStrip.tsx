"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import type { WorkflowStageStatus } from "@/lib/documents/related";

export interface WorkflowStripProps {
  poId: string;
  stages: WorkflowStageStatus[];
  isReadOnly?: boolean;
}

export function WorkflowStrip({
  poId,
  stages,
  isReadOnly = false,
}: WorkflowStripProps) {
  const router = useRouter();

  return (
    <Card className="no-print">
      <CardHeader>
        <h2 className="text-sm font-semibold text-neutral-900">
          Status Alur Dokumen
        </h2>
        <p className="text-xs text-neutral-500 mt-0.5">
          Klik tahap hijau untuk melihat dokumen atau tombol + untuk membuat tahap berikutnya dengan acuan terisi otomatis.
        </p>
      </CardHeader>
      <CardBody>
        <div className="flex flex-wrap items-center gap-2">
          {stages.map((stage) => {
            if (stage.docId) {
              return (
                <Link
                  key={stage.type}
                  href={`/app/dokumen/${stage.type}/${stage.docId}`}
                  title={stage.documentNumber || stage.label}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-success-light text-success-700 hover:brightness-95 transition-all"
                >
                  <span>&#10003;</span>
                  <span>{stage.label}</span>
                </Link>
              );
            }

            return (
              <button
                key={stage.type}
                type="button"
                disabled={isReadOnly}
                onClick={() =>
                  router.push(
                    `/app/dokumen/${stage.type}/baru?ref=SuratPesanan:${poId}`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-700 hover:bg-primary-light hover:text-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>+</span>
                <span>{stage.label}</span>
              </button>
            );
          })}
        </div>
      </CardBody>
    </Card>
  );
}
