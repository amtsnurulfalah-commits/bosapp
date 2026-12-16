import Link from "next/link";
import { redirect } from "next/navigation";
import { requireTenantSession } from "@/lib/session";
import {
  DOCUMENT_TYPE_META,
  isValidDocumentType,
} from "@/lib/documents/types";
import { listSuppliers } from "@/lib/documents/queries";
import { DocumentForm, type InitialRefParam } from "@/components/documents/DocumentForm";

function parseRefParam(raw: string | undefined): InitialRefParam | undefined {
  if (!raw) return undefined;
  const [sourceType, sourceId] = raw.split(":");
  if (!sourceType || !sourceId || !isValidDocumentType(sourceType)) {
    return undefined;
  }
  return { sourceType, sourceId };
}

export default async function NewDocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const { type } = await params;
  if (!isValidDocumentType(type)) {
    redirect("/app/dashboard");
  }

  const sp = await searchParams;
  const ctx = await requireTenantSession();
  const meta = DOCUMENT_TYPE_META[type];
  const suppliers = await listSuppliers(ctx.user.id, ctx.schoolId);
  const initialRef = parseRefParam(sp.ref);

  return (
    <div className="space-y-6 animate-slide-up max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Buat {meta.label}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            Nomor dokumen diterbitkan otomatis saat disimpan dan bersifat permanen.
          </p>
        </div>
        <Link
          href={`/app/dokumen/${type}`}
          className="text-sm font-medium text-neutral-600 hover:text-neutral-900"
        >
          &larr; Kembali
        </Link>
      </div>

      <DocumentForm
        type={type}
        mode="create"
        initialRef={initialRef}
        suppliers={suppliers}
        isReadOnly={Boolean(ctx.tenantState?.isReadOnly)}
      />
    </div>
  );
}
