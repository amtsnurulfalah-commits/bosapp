import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireTenantSession } from "@/lib/session";
import {
  DOCUMENT_TYPE_META,
  isValidDocumentType,
} from "@/lib/documents/types";
import { getDocument, listSuppliers } from "@/lib/documents/queries";
import { DocumentForm } from "@/components/documents/DocumentForm";

export default async function EditDocumentPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  if (!isValidDocumentType(type)) {
    redirect("/app/dashboard");
  }

  const ctx = await requireTenantSession();
  const [doc, suppliers] = await Promise.all([
    getDocument(ctx.user.id, ctx.schoolId, id, type),
    listSuppliers(ctx.user.id, ctx.schoolId),
  ]);

  if (!doc) {
    notFound();
  }

  const meta = DOCUMENT_TYPE_META[type];

  return (
    <div className="space-y-6 animate-slide-up max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Sunting {meta.label}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 font-mono">
            {doc.documentNumber}
          </p>
        </div>
        <Link
          href={`/app/dokumen/${type}/${doc.id}`}
          className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
        >
          &larr; Pratinjau
        </Link>
      </div>

      <DocumentForm
        type={type}
        mode="edit"
        documentId={doc.id}
        documentNumber={doc.documentNumber}
        initialData={doc.data}
        suppliers={suppliers}
        isReadOnly={Boolean(ctx.tenantState?.isReadOnly)}
      />
    </div>
  );
}
