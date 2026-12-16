import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Card, CardBody } from "@/components/ui/Card";
import { requireTenantSession } from "@/lib/session";
import {
  DOCUMENT_TYPE_META,
  isValidDocumentType,
} from "@/lib/documents/types";
import { getDocument } from "@/lib/documents/queries";
import { getDocumentPackage, getRelatedDocuments } from "@/lib/documents/related";
import { getTenantSchool } from "@/lib/db/repositories/tenant";
import { normalizeKopLines } from "@/lib/tenant/helpers";
import { getPublicStorageUrl } from "@/lib/storage";
import { DocumentPrint } from "@/components/print/DocumentPrint";
import { PackagePrint } from "@/components/print/PackagePrint";
import { PrintController } from "@/components/print/PrintController";
import { SendEmailDialog } from "@/components/documents/SendEmailDialog";
import { WorkflowStrip } from "@/components/documents/WorkflowStrip";
import { RelatedPanel } from "@/components/documents/RelatedPanel";
import type { PrintSchoolProfile } from "@/components/print/KopHeader";

export default async function DocumentPreviewPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  if (!isValidDocumentType(type)) {
    redirect("/app/dashboard");
  }

  const ctx = await requireTenantSession();
  const [doc, school] = await Promise.all([
    getDocument(ctx.user.id, ctx.schoolId, id, type),
    getTenantSchool(ctx.user.id, ctx.schoolId),
  ]);

  if (!doc || !school) {
    notFound();
  }

  const meta = DOCUMENT_TYPE_META[type];
  const isReadOnly = Boolean(ctx.tenantState?.isReadOnly);
  const isTrial = ctx.tenantState?.status === "trial";
  const canPrintPackage = Boolean(ctx.tenantState?.canPrintPackage);
  const canSendEmail = Boolean(ctx.tenantState?.canSendEmail);
  const supportsPackage = doc.type === "Kuitansi" || doc.type === "SuratPesanan";

  const [related, packageDocs] = await Promise.all([
    getRelatedDocuments(ctx.user.id, ctx.schoolId, doc),
    supportsPackage
      ? getDocumentPackage(ctx.user.id, ctx.schoolId, doc.id)
      : Promise.resolve([doc]),
  ]);

  const printSchool: PrintSchoolProfile = {
    institutionType: school.institutionType,
    name: school.name,
    shortName: school.shortName,
    npsn: school.npsn,
    nsm: school.nsm,
    headName: school.headName,
    treasurerName: school.treasurerName,
    address: school.address,
    timezone: school.timezone,
    kopLines: normalizeKopLines(school.kopLines),
    logoCount: school.logoCount,
    logoLeftUrl: getPublicStorageUrl(school.logoLeftPath),
    logoRightUrl: getPublicStorageUrl(school.logoRightPath),
  };

  return (
    <div className="space-y-6 animate-slide-up max-w-4xl">
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">{meta.label}</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Pratinjau dokumen siap cetak (kertas F4/Folio
            {doc.type === "SuratTandaTerima" ? " — Lanskap" : ""}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/app/dokumen/${type}`}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700"
          >
            Kembali
          </Link>
          {!isReadOnly && (
            <Link
              href={`/app/dokumen/${type}/${doc.id}/sunting`}
              className="px-4 py-2 text-sm font-medium rounded-xl border border-neutral-200 bg-white hover:bg-neutral-50 text-neutral-700"
            >
              Edit
            </Link>
          )}
          <PrintController
            documentId={doc.id}
            singleContainerId="single-print-source"
            packageContainerId={supportsPackage ? "package-print-source" : undefined}
            showPackageButton={supportsPackage}
            canPrintPackage={canPrintPackage}
            isReadOnly={isReadOnly}
            packageCount={packageDocs.length}
          />
          <SendEmailDialog
            type={doc.type}
            documentId={doc.id}
            defaultRecipient={ctx.user.email}
            showPackageOption={doc.type === "Kuitansi" && packageDocs.length > 1}
            canSendSingle={canSendEmail}
            canSendPackage={canSendEmail && canPrintPackage}
            isTrial={isTrial}
            isReadOnly={isReadOnly}
          />
        </div>
      </div>

      {/* Pratinjau layar memakai komponen DocumentPrint yang sama dengan cetak & PDF */}
      <Card className="overflow-x-auto">
        <CardBody className="p-6 sm:p-8">
          <div id="single-print-source">
            <DocumentPrint doc={doc} school={printSchool} />
          </div>
        </CardBody>
      </Card>

      {/* Wadah tersembunyi untuk Cetak Paket */}
      {supportsPackage && (
        <div id="package-print-source" className="hidden" aria-hidden="true">
          <PackagePrint docs={packageDocs} school={printSchool} />
        </div>
      )}

      {doc.type === "SuratPesanan" && related.workflowStages && (
        <WorkflowStrip
          poId={doc.id}
          stages={related.workflowStages}
          isReadOnly={isReadOnly}
        />
      )}

      <RelatedPanel related={related} timezone={ctx.timezone} />
    </div>
  );
}
