import React from "react";
import { readFileSync } from "fs";
import path from "path";
import type { DocumentRecord } from "@/lib/documents/queries";
import { DocumentPrint } from "@/components/print/DocumentPrint";
import { PackagePrint } from "@/components/print/PackagePrint";
import type { PrintSchoolProfile } from "@/components/print/KopHeader";

let cachedPrintCss: string | null = null;

function getPrintCss(): string {
  if (cachedPrintCss !== null) return cachedPrintCss;
  try {
    const cssPath = path.join(process.cwd(), "src", "styles", "print.css");
    cachedPrintCss = readFileSync(cssPath, "utf8");
  } catch {
    cachedPrintCss =
      "@page { size: 215mm 330mm; margin: 10mm 10mm 10mm 30mm; } @page stt-landscape { size: 330mm 215mm; }";
  }
  return cachedPrintCss;
}

async function renderMarkup(element: React.ReactElement): Promise<string> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  return renderToStaticMarkup(element);
}

/**
 * Merender satu dokumen menjadi HTML cetak mandiri memakai komponen React yang sama
 * dengan pratinjau layar & cetak browser (tanpa duplikasi renderer) [D20][I43].
 */
export async function renderDocumentToPrintHtml(
  doc: DocumentRecord,
  school: PrintSchoolProfile
): Promise<string> {
  const body = await renderMarkup(
    React.createElement(DocumentPrint, { doc, school })
  );
  const css = getPrintCss();

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${doc.documentNumber} — BOSAPP</title>
  <style>${css}</style>
</head>
<body>${body}</body>
</html>`;
}

/**
 * Merender paket rantai dokumen menjadi HTML cetak gabungan dengan page-break antar dokumen.
 */
export async function renderPackageToPrintHtml(
  docs: readonly DocumentRecord[],
  school: PrintSchoolProfile
): Promise<string> {
  const body = await renderMarkup(
    React.createElement(PackagePrint, { docs, school })
  );
  const css = getPrintCss();
  const title = docs[0]?.documentNumber ?? "Paket SPJ";

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Paket ${title} — BOSAPP</title>
  <style>${css}</style>
</head>
<body>${body}</body>
</html>`;
}

function escapePdfText(text: string): string {
  return text
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Menghasilkan berkas PDF 1.4 valid secara murni di server (serverless-safe, tanpa binary eksternal)
 * dari ringkasan baris teks HTML cetak, siap dipakai sebagai lampiran email Fase 7–8.
 */
export function buildPdfBufferFromLines(title: string, lines: string[]): Buffer {
  const pageLines = [title, "", ...lines].slice(0, 52);
  const contentOps = [
    "BT",
    "/F1 10 Tf",
    "50 780 Td",
    "14 TL",
    ...pageLines.map((line, i) =>
      i === 0 ? `(${escapePdfText(line)}) Tj` : `T* (${escapePdfText(line)}) Tj`
    ),
    "ET",
  ].join("\n");

  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push(
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 609 935] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
  );
  objects.push(
    `5 0 obj\n<< /Length ${Buffer.byteLength(contentOps, "utf8")} >>\nstream\n${contentOps}\nendstream\nendobj\n`
  );

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, "utf8"));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, "utf8");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, "utf8");
}

export async function renderDocumentToPdfBuffer(
  doc: DocumentRecord,
  school: PrintSchoolProfile
): Promise<Buffer> {
  const html = await renderDocumentToPrintHtml(doc, school);
  const plainLines = html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "\n")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  return buildPdfBufferFromLines(`${doc.type} - ${doc.documentNumber}`, plainLines);
}

export async function renderPackageToPdfBuffer(
  docs: readonly DocumentRecord[],
  school: PrintSchoolProfile
): Promise<Buffer> {
  const html = await renderPackageToPrintHtml(docs, school);
  const plainLines = html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "\n")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const title = `Paket SPJ (${docs.length} dokumen) - ${docs[0]?.documentNumber ?? ""}`;
  return buildPdfBufferFromLines(title, plainLines);
}
