import Link from "next/link";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { IconCheckCircle, IconShield } from "@/components/ui/Icons";
import { CURRENT_LEGAL_VERSION } from "@/lib/legal-platform";

export interface LegalConsentSectionProps {
  legalAcceptedAt: Date | null;
  legalAcceptedVersion: string | null;
  timezone: string;
}

function formatAcceptedDateTime(date: Date, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: timezone || "Asia/Jakarta",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "long",
      timeStyle: "short",
      timeZone: "Asia/Jakarta",
    }).format(date);
  }
}

export function LegalConsentSection({
  legalAcceptedAt,
  legalAcceptedVersion,
  timezone,
}: LegalConsentSectionProps) {
  const versionLabel = legalAcceptedVersion
    ? `v${legalAcceptedVersion}`
    : `v${CURRENT_LEGAL_VERSION}`;

  return (
    <Card>
      <CardHeader className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-primary-light text-primary flex items-center justify-center shrink-0">
          <IconShield className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-base font-bold text-neutral-900">
            Persetujuan Dokumen Legal
          </h2>
          <p className="text-xs text-neutral-500">
            Jejak audit persetujuan Syarat &amp; Ketentuan, Kebijakan Privasi, dan
            Keamanan Data BOSAPP (UU PDP).
          </p>
        </div>
      </CardHeader>

      <CardBody className="space-y-4">
        {legalAcceptedAt ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-success-light/60 border border-success/20">
            <div className="flex items-start gap-2.5">
              <IconCheckCircle className="w-5 h-5 text-success shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-neutral-900">
                  Disetujui saat pendaftaran satuan pendidikan
                </p>
                <p className="text-xs text-neutral-600">
                  Waktu persetujuan:{" "}
                  <strong className="text-neutral-800">
                    {formatAcceptedDateTime(legalAcceptedAt, timezone)}
                  </strong>
                </p>
              </div>
            </div>
            <span className="self-start sm:self-center inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-white text-success-700 border border-success/25 shrink-0">
              {versionLabel}
            </span>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200/80 text-xs text-neutral-600 leading-relaxed">
            <p className="font-semibold text-neutral-800">
              Belum tercatat (terdaftar sebelum pembaruan pencatatan persetujuan)
            </p>
            <p className="mt-1">
              Satuan pendidikan Anda terdaftar sebelum mekanisme pencatatan waktu
              persetujuan otomatis diaktifkan. Anda tetap dapat meninjau seluruh
              dokumen legal terbaru melalui tautan di bawah ini.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-neutral-500 mr-1">Tinjau dokumen:</span>
          <Link
            href="/syarat-ketentuan?from=/app/pengaturan"
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-700 font-medium hover:border-primary/40 hover:text-primary transition-colors"
          >
            Syarat &amp; Ketentuan
          </Link>
          <Link
            href="/kebijakan-privasi?from=/app/pengaturan"
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-700 font-medium hover:border-primary/40 hover:text-primary transition-colors"
          >
            Kebijakan Privasi
          </Link>
          <Link
            href="/keamanan-data?from=/app/pengaturan"
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-neutral-200 bg-white text-neutral-700 font-medium hover:border-primary/40 hover:text-primary transition-colors"
          >
            Keamanan Data
          </Link>
        </div>
      </CardBody>
    </Card>
  );
}
