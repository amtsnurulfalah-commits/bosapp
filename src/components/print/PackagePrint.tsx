import React from "react";
import type { DocumentRecord } from "@/lib/documents/queries";
import type { PrintSchoolProfile } from "./KopHeader";
import { DocumentPrint } from "./DocumentPrint";

export function PackagePrint({
  docs,
  school,
}: {
  docs: readonly DocumentRecord[];
  school: PrintSchoolProfile;
}) {
  return (
    <div className="print-package">
      {docs.map((doc) => (
        <DocumentPrint key={doc.id} doc={doc} school={school} />
      ))}
    </div>
  );
}
