import { cache } from "react";
import { withTenantTx } from "@/lib/db/tenant";
import { getTenantYear } from "@/lib/format/date";
import { TYPE_ORDER, type DocumentType } from "./types";
import type { DocumentPayload, DocumentTotals } from "./schemas";

export interface DocumentRecord {
  id: string;
  schoolId: string;
  type: DocumentType;
  documentNumber: string;
  seq: number;
  year: number;
  date: string;
  refPoId: string | null;
  refOfferId: string | null;
  refRequestId: string | null;
  refBaknhId: string | null;
  refRevisiId: string | null;
  refApprovalId: string | null;
  refInvoiceId: string | null;
  refHandoverId: string | null;
  refReceiptId: string | null;
  data: DocumentPayload;
  totals: DocumentTotals;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentListResult {
  items: DocumentRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SupplierSuggestion {
  name: string;
  address: string;
}

export interface ReferenceDocumentOption {
  id: string;
  documentNumber: string;
  date: string;
  supplierName: string;
}

export interface DashboardSummary {
  year: number;
  counts: Record<DocumentType, number>;
  total: number;
}

interface RawDocRow {
  id: string;
  school_id: string;
  type: DocumentType;
  document_number: string;
  seq: number;
  year: number;
  date: Date | string;
  ref_po_id: string | null;
  ref_offer_id: string | null;
  ref_request_id: string | null;
  ref_baknh_id: string | null;
  ref_revisi_id: string | null;
  ref_approval_id: string | null;
  ref_invoice_id: string | null;
  ref_handover_id: string | null;
  ref_receipt_id: string | null;
  data: DocumentPayload;
  totals: DocumentTotals;
  created_at: Date;
  updated_at: Date;
}

function toIsoDateOnly(val: Date | string): string {
  if (typeof val === "string") return val.slice(0, 10);
  const y = val.getFullYear();
  const m = String(val.getMonth() + 1).padStart(2, "0");
  const d = String(val.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function mapDocRow(r: RawDocRow): DocumentRecord {
  return {
    id: r.id,
    schoolId: r.school_id,
    type: r.type,
    documentNumber: r.document_number,
    seq: r.seq,
    year: r.year,
    date: toIsoDateOnly(r.date),
    refPoId: r.ref_po_id,
    refOfferId: r.ref_offer_id,
    refRequestId: r.ref_request_id,
    refBaknhId: r.ref_baknh_id,
    refRevisiId: r.ref_revisi_id,
    refApprovalId: r.ref_approval_id,
    refInvoiceId: r.ref_invoice_id,
    refHandoverId: r.ref_handover_id,
    refReceiptId: r.ref_receipt_id,
    data: r.data,
    totals: r.totals ?? { grandTotal: 0 },
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
  };
}

export async function listDocuments(
  userId: string,
  schoolId: string,
  type: DocumentType,
  options?: {
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    pageSize?: number;
  }
): Promise<DocumentListResult> {
  const pageSize = Math.min(50, Math.max(1, options?.pageSize ?? 20));
  const page = Math.max(1, options?.page ?? 1);
  const offset = (page - 1) * pageSize;

  const conditions: string[] = ["school_id = $1", "type = $2"];
  const params: unknown[] = [schoolId, type];

  const search = options?.search?.trim();
  if (search) {
    params.push(`%${search}%`);
    const idx = params.length;
    conditions.push(`(document_number ilike $${idx} or data::text ilike $${idx})`);
  }

  if (options?.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(options.dateFrom)) {
    params.push(options.dateFrom);
    conditions.push(`date >= $${params.length}::date`);
  }

  if (options?.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(options.dateTo)) {
    params.push(options.dateTo);
    conditions.push(`date <= $${params.length}::date`);
  }

  const whereSql = conditions.join(" and ");

  return withTenantTx(userId, async (client) => {
    const listParams = [...params, pageSize, offset];
    const { rows } = await client.query<RawDocRow & { __total_count: string }>(
      `select *, count(*) over()::text as __total_count
       from documents
       where ${whereSql}
       order by created_at desc, date desc
       limit $${listParams.length - 1} offset $${listParams.length}`,
      listParams
    );

    let total = Number(rows[0]?.__total_count ?? 0);
    if (rows.length === 0 && page > 1) {
      const { rows: countRows } = await client.query<{ cnt: string }>(
        `select count(*)::text as cnt from documents where ${whereSql}`,
        params
      );
      total = Number(countRows[0]?.cnt ?? 0);
    }

    return {
      items: rows.map(mapDocRow),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    };
  });
}

export async function getDocument(
  userId: string,
  schoolId: string,
  docId: string,
  expectedType?: DocumentType
): Promise<DocumentRecord | null> {
  return withTenantTx(userId, async (client) => {
    const params: unknown[] = [docId, schoolId];
    let sql = `select * from documents where id = $1 and school_id = $2`;
    if (expectedType) {
      params.push(expectedType);
      sql += ` and type = $3`;
    }
    sql += ` limit 1`;
    const { rows } = await client.query<RawDocRow>(sql, params);
    return rows[0] ? mapDocRow(rows[0]) : null;
  });
}

export async function listReferenceDocuments(
  userId: string,
  schoolId: string,
  type: DocumentType
): Promise<ReferenceDocumentOption[]> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      id: string;
      document_number: string;
      date: Date | string;
      supplier_name: string | null;
    }>(
      `select id, document_number, date,
              coalesce(data->>'supplierName', data->>'vendorName', data->>'activityName', '') as supplier_name
       from documents
       where school_id = $1 and type = $2
       order by created_at desc
       limit 200`,
      [schoolId, type]
    );

    return rows.map((r) => ({
      id: r.id,
      documentNumber: r.document_number,
      date: toIsoDateOnly(r.date),
      supplierName: r.supplier_name || "",
    }));
  });
}

/**
 * Agregasi daftar pemasok unik + alamat terbaru dari seluruh dokumen tenant (<datalist>) [inventaris §6.4].
 */
export async function listSuppliers(
  userId: string,
  schoolId: string
): Promise<SupplierSuggestion[]> {
  return withTenantTx(userId, async (client) => {
    const { rows } = await client.query<{
      supplier_name: string;
      supplier_address: string;
    }>(
      `select distinct on (lower(trim(name_val)))
         trim(name_val) as supplier_name,
         coalesce(trim(addr_val), '') as supplier_address
       from (
         select
           coalesce(data->>'supplierName', data->>'vendorName') as name_val,
           coalesce(data->>'supplierAddress', data->>'vendorLocation') as addr_val,
           created_at
         from documents
         where school_id = $1
       ) sub
       where name_val is not null and trim(name_val) <> ''
       order by lower(trim(name_val)), created_at desc
       limit 200`,
      [schoolId]
    );

    return rows.map((r) => ({
      name: r.supplier_name,
      address: r.supplier_address,
    }));
  });
}

/**
 * Ringkasan jumlah dokumen tahun kalender tenant berjalan per 10 tipe (satu sumber untuk Dashboard & Sidebar) [D21].
 */
export const getDashboardSummary = cache(async function getDashboardSummary(
  userId: string,
  schoolId: string,
  timezone: string = "Asia/Jakarta"
): Promise<DashboardSummary> {
  const year = getTenantYear(new Date(), timezone);
  const counts = {} as Record<DocumentType, number>;
  for (const t of TYPE_ORDER) {
    counts[t] = 0;
  }

  const rows = await withTenantTx(userId, async (client) => {
    const { rows: grouped } = await client.query<{ type: DocumentType; cnt: string }>(
      `select type, count(*)::text as cnt
       from documents
       where school_id = $1 and year = $2
       group by type`,
      [schoolId, year]
    );
    return grouped;
  });

  let total = 0;
  for (const row of rows) {
    if (row.type in counts) {
      const n = Number(row.cnt);
      counts[row.type] = n;
      total += n;
    }
  }

  return { year, counts, total };
});
