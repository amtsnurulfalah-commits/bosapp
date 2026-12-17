import React from "react";
import { LightboxImage } from "@/components/ui/LightboxImage";
import type { KopLine } from "@/lib/db/repositories/tenant";

export interface PrintSchoolProfile {
  institutionType: "school" | "madrasah";
  name: string;
  shortName: string;
  npsn: string;
  nsm?: string | null;
  headName: string;
  treasurerName: string;
  address: string;
  timezone: string;
  kopLines: KopLine[];
  logoCount: 1 | 2;
  logoLeftUrl?: string | null;
  logoRightUrl?: string | null;
}

export function KopHeader({ school }: { school: PrintSchoolProfile }) {
  const customLines = (school.kopLines ?? []).filter(
    (l) => typeof l.text === "string" && l.text.trim().length > 0
  );

  return (
    <div className="kop-wrap">
      <div className="kop-logo">
        {school.logoLeftUrl ? (
          <LightboxImage
            src={school.logoLeftUrl}
            alt="Logo Kiri"
            caption={`Logo Kiri — ${school.name}`}
            wrapperClassName="w-full h-full"
            imgClassName="max-w-full max-h-full object-contain"
            hideFallbackOnPrint
          />
        ) : null}
      </div>

      <div className="kop-text">
        {customLines.length > 0 ? (
          customLines.map((line, idx) => (
            <div
              key={idx}
              style={{
                fontSize: `${line.fontSize}pt`,
                fontWeight: line.bold ? 700 : 400,
                fontStyle: line.italic ? "italic" : "normal",
              }}
            >
              {line.text}
            </div>
          ))
        ) : (
          <>
            <div style={{ fontSize: "14pt", fontWeight: 700, textTransform: "uppercase" }}>
              {school.name}
            </div>
            {school.address && <div style={{ fontSize: "10pt" }}>{school.address}</div>}
            <div style={{ fontSize: "9.5pt" }}>
              NPSN: {school.npsn}
              {school.institutionType === "madrasah" && school.nsm
                ? ` | NSM: ${school.nsm}`
                : ""}
            </div>
          </>
        )}
      </div>

      <div className="kop-logo">
        {school.logoCount === 2 && school.logoRightUrl ? (
          <LightboxImage
            src={school.logoRightUrl}
            alt="Logo Kanan"
            caption={`Logo Kanan — ${school.name}`}
            wrapperClassName="w-full h-full"
            imgClassName="max-w-full max-h-full object-contain"
            hideFallbackOnPrint
          />
        ) : null}
      </div>
    </div>
  );
}
