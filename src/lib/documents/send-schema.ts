import { z } from "zod";

export const MAX_EMAIL_RECIPIENTS = 2;

export const sendDocumentEmailSchema = z.object({
  documentId: z.string().uuid("ID dokumen tidak valid."),
  kind: z.enum(["single", "package"]),
  recipients: z
    .array(
      z
        .string()
        .trim()
        .email("Format alamat email penerima tidak valid.")
        .transform((v) => v.toLowerCase())
    )
    .min(1, "Masukkan minimal 1 alamat email penerima.")
    .max(
      MAX_EMAIL_RECIPIENTS,
      `Maksimal ${MAX_EMAIL_RECIPIENTS} penerima per pengiriman.`
    ),
  note: z
    .string()
    .trim()
    .max(500, "Pesan pengantar maksimal 500 karakter.")
    .optional()
    .default(""),
});

export type SendDocumentEmailInput = z.infer<typeof sendDocumentEmailSchema>;
