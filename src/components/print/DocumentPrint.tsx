import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import type { PrintSchoolProfile } from "./KopHeader";
import { SuratPesananPrint } from "./types/SuratPesananPrint";
import { VendorLetterPrint } from "./types/VendorLetterPrint";
import { NegotiationPrint } from "./types/NegotiationPrint";
import { HandoverPrint } from "./types/HandoverPrint";
import { KuitansiPrint } from "./types/KuitansiPrint";
import { SuratTandaTerimaPrint } from "./types/SuratTandaTerimaPrint";

export interface DocumentPrintProps {
  doc: DocumentRecord;
  school: PrintSchoolProfile;
}

/**
 * Komponen render dokumen satu sumber kebenaran:
 * dipakai oleh pratinjau layar, cetak browser, dan render HTML/PDF server [D20][I43].
 */
export function DocumentPrint({ doc, school }: DocumentPrintProps) {
  switch (doc.type) {
    case "SuratPesanan":
      return <SuratPesananPrint doc={doc} school={school} />;
    case "SuratPenawaran":
    case "SuratPenawaranHargaRevisi":
    case "SuratTagihan":
      return <VendorLetterPrint doc={doc} school={school} />;
    case "SuratPermintaanPenurunanHarga":
    case "BeritaAcaraKlarifikasiNegosiasiHarga":
    case "SuratPersetujuanPemesanan":
      return <NegotiationPrint doc={doc} school={school} />;
    case "BeritaAcaraSerahTerima":
      return <HandoverPrint doc={doc} school={school} />;
    case "Kuitansi":
      return <KuitansiPrint doc={doc} school={school} />;
    case "SuratTandaTerima":
      return <SuratTandaTerimaPrint doc={doc} school={school} />;
  }
}
