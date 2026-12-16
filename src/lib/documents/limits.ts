/**
 * Batas validasi seragam dokumen (klien & server) sesuai Seksi 6 & inventaris §7.
 */
export const DOCUMENT_LIMITS = {
  AMOUNT_MIN: 1,
  AMOUNT_MAX: 999_999_999,
  QTY_MIN: 1,
  QTY_MAX: 99_999,
  ITEMS_MIN: 1,
  ITEMS_MAX: 50,
  NAME_MAX: 120,
  ADDRESS_MAX: 400,
  NOTE_MAX: 1000,
  ITEM_NAME_MAX: 200,
  ITEM_SPEC_MAX: 200,
  UNIT_MAX: 30,
  STT_NAME_MAX: 120,
  STT_POSITION_MAX: 120,
  STT_DETAIL_MAX: 400,
  MANUAL_REF_MAX: 120,
  PROOF_NO_MAX: 120,
  ACTIVITY_CODE_MAX: 60,
  USAGE_MAX: 400,
} as const;
