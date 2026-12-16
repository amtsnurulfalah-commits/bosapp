"use server";

import { revalidatePath } from "next/cache";
import { requireTenantSession } from "@/lib/session";
import { isValidDocumentType, type DocumentType } from "@/lib/documents/types";
import {
  createDocument,
  deleteDocument,
  updateDocument,
  type SavedDocumentResult,
} from "@/lib/documents/service";
import {
  listReferenceDocuments,
  type ReferenceDocumentOption,
} from "@/lib/documents/queries";
import {
  resolveAutofillForTarget,
  type AutofillPayload,
} from "@/lib/documents/chain";
import { sendDocumentByEmail } from "@/lib/documents/send";
import { errResult, okResult, type ActionResult } from "@/lib/action-result";

export async function createDocumentAction(
  type: DocumentType,
  payload: unknown
): Promise<ActionResult<SavedDocumentResult>> {
  if (!isValidDocumentType(type)) {
    return errResult("VALIDATION", "Tipe dokumen tidak valid.");
  }
  const ctx = await requireTenantSession();
  const res = await createDocument(ctx.user.id, ctx.schoolId, payload);
  if (res.ok) {
    revalidatePath(`/app/dokumen/${type}`);
    revalidatePath("/app/dashboard");
    revalidatePath("/app", "layout");
  }
  return res;
}

export async function updateDocumentAction(
  type: DocumentType,
  docId: string,
  payload: unknown
): Promise<ActionResult<SavedDocumentResult>> {
  if (!isValidDocumentType(type)) {
    return errResult("VALIDATION", "Tipe dokumen tidak valid.");
  }
  const ctx = await requireTenantSession();
  const res = await updateDocument(ctx.user.id, ctx.schoolId, docId, payload);
  if (res.ok) {
    revalidatePath(`/app/dokumen/${type}`);
    revalidatePath(`/app/dokumen/${type}/${docId}`);
    revalidatePath("/app/dashboard");
  }
  return res;
}

export async function deleteDocumentAction(
  type: DocumentType,
  docId: string
): Promise<ActionResult<{ deleted: true }>> {
  if (!isValidDocumentType(type)) {
    return errResult("VALIDATION", "Tipe dokumen tidak valid.");
  }
  const ctx = await requireTenantSession();
  const res = await deleteDocument(ctx.user.id, ctx.schoolId, ctx.role, docId);
  if (res.ok) {
    revalidatePath(`/app/dokumen/${type}`);
    revalidatePath("/app/dashboard");
    revalidatePath("/app", "layout");
  }
  return res;
}

export async function listReferenceDocumentsAction(
  sourceType: DocumentType
): Promise<ActionResult<ReferenceDocumentOption[]>> {
  if (!isValidDocumentType(sourceType)) {
    return errResult("VALIDATION", "Tipe dokumen acuan tidak valid.");
  }
  const ctx = await requireTenantSession();
  const options = await listReferenceDocuments(ctx.user.id, ctx.schoolId, sourceType);
  return okResult(options);
}

export async function resolveAutofillAction(
  targetType: DocumentType,
  sourceType: DocumentType,
  sourceId: string
): Promise<ActionResult<AutofillPayload | null>> {
  if (!isValidDocumentType(targetType) || !isValidDocumentType(sourceType)) {
    return errResult("VALIDATION", "Tipe dokumen tidak valid.");
  }
  const ctx = await requireTenantSession();
  const payload = await resolveAutofillForTarget(
    ctx.user.id,
    ctx.schoolId,
    targetType,
    sourceType,
    sourceId
  );
  return okResult(payload);
}

export async function sendDocumentEmailAction(
  type: DocumentType,
  input: unknown
) {
  if (!isValidDocumentType(type)) {
    return errResult("VALIDATION", "Tipe dokumen tidak valid.");
  }
  const ctx = await requireTenantSession();
  return sendDocumentByEmail(ctx.user.id, ctx.schoolId, input);
}
