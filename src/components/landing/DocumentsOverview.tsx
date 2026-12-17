import { DocumentTypeIcon } from "@/components/ui/Icons";
import { DOCUMENT_TYPE_META, TYPE_ORDER } from "@/lib/documents/types";

export function DocumentsOverview() {
  return (
    <section
      id="dokumen"
      className="scroll-mt-20 py-14 sm:py-16 px-4 bg-white/70 border-y border-neutral-200/70"
    >
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900">
            10 Jenis Dokumen SPJ Pengadaan BOS
          </h2>
          <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
            Seluruh dokumen pengadaan barang/jasa sekolah dan madrasah terhubung
            dalam satu sistem dengan penomoran permanen dan format cetak resmi
            F4/Folio.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {TYPE_ORDER.map((docType, idx) => {
            const meta = DOCUMENT_TYPE_META[docType];
            return (
              <div
                key={docType}
                className="bg-white border border-neutral-200/80 rounded-2xl p-4 shadow-card card-interactive flex flex-col justify-between gap-2.5"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold text-white bg-indigo-600 bg-gradient-to-r ${meta.accentGradient} shadow-sm`}
                    >
                      <DocumentTypeIcon
                        type={docType}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                      <span>{meta.code}</span>
                    </span>
                    <span className="text-xs font-semibold text-neutral-400 tabular-nums">
                      #{String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-neutral-900 leading-snug">
                    {meta.label}
                  </p>
                </div>
                <p className="text-[11px] text-neutral-500">
                  {meta.isVendorDoc
                    ? "Format Surat Vendor (Serif)"
                    : "Format Surat Sekolah"}
                  {docType === "SuratTandaTerima" ? " · Cetak Lanskap" : ""}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
