const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB [C9][F36]

const ALLOWED_IMAGE_MIME = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/jpg", "jpg"],
  ["image/webp", "webp"],
]);

const ALLOWED_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp"]);

export interface ValidatedImageUpload {
  buffer: Buffer;
  contentType: string;
  extension: string;
  size: number;
}

function hasValidImageMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === "png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (ext === "jpg" || ext === "jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === "webp") {
    return (
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export async function validateImageFile(file: File): Promise<ValidatedImageUpload> {
  if (!file || file.size === 0) {
    throw new Error("Berkas gambar tidak boleh kosong.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Ukuran berkas melebihi batas maksimal 5 MB.");
  }

  const mime = (file.type || "").toLowerCase();
  const mappedExt = ALLOWED_IMAGE_MIME.get(mime);
  const rawNameExt = (file.name.split(".").pop() || "").toLowerCase();

  if (!mappedExt || (rawNameExt && !ALLOWED_EXTENSIONS.has(rawNameExt))) {
    throw new Error("Format berkas harus PNG, JPEG, JPG, atau WebP.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageMagicBytes(buffer, mappedExt)) {
    throw new Error("Isi berkas gambar tidak valid atau rusak.");
  }

  return {
    buffer,
    contentType: mime === "image/jpg" ? "image/jpeg" : mime,
    extension: mappedExt,
    size: buffer.length,
  };
}

function getStorageConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "bosapp";

  if (!url || !serviceKey) {
    throw new Error(
      "SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di environment server."
    );
  }
  return { url, serviceKey, bucket };
}

export async function uploadToStorage(
  objectPath: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const { url, serviceKey, bucket } = getStorageConfig();
  const cleanPath = objectPath.replace(/^\/+/, "");
  const endpoint = `${url}/storage/v1/object/${bucket}/${cleanPath}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      "Content-Type": contentType,
      "x-upsert": "true",
    },
    body: new Uint8Array(buffer),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gagal mengunggah berkas ke Storage (${response.status}): ${errText}`);
  }

  return cleanPath;
}

export async function deleteFromStorage(objectPath: string): Promise<void> {
  const { url, serviceKey, bucket } = getStorageConfig();
  const cleanPath = objectPath.replace(/^\/+/, "");
  const endpoint = `${url}/storage/v1/object/${bucket}/${cleanPath}`;

  await fetch(endpoint, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  }).catch(() => undefined);
}

export function getPublicStorageUrl(objectPath: string | null | undefined): string | null {
  if (!objectPath) return null;
  const baseUrl = (
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).replace(/\/+$/, "");
  if (!baseUrl) return null;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "bosapp";
  const cleanPath = objectPath.replace(/^\/+/, "");
  return `${baseUrl}/storage/v1/object/public/${bucket}/${cleanPath}`;
}

export function buildSchoolLogoPath(
  schoolId: string,
  side: "left" | "right",
  extension: string
): string {
  return `school/${schoolId}/logos/${side}-${Date.now()}.${extension}`;
}

export function buildPaymentProofPath(
  schoolId: string,
  submissionId: string,
  extension: string
): string {
  return `school/${schoolId}/payment-proofs/${submissionId}-${Date.now()}.${extension}`;
}

export function buildInvoicePdfPath(
  schoolId: string,
  invoiceNumber: string
): string {
  const safeName = invoiceNumber.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `school/${schoolId}/invoices/${safeName}.pdf`;
}

export async function createSignedStorageUrl(
  objectPath: string,
  expiresInSeconds: number = 3600
): Promise<string | null> {
  try {
    const { url, serviceKey, bucket } = getStorageConfig();
    const cleanPath = objectPath.replace(/^\/+/, "");
    const endpoint = `${url}/storage/v1/object/sign/${bucket}/${cleanPath}`;

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: expiresInSeconds }),
    });

    if (!response.ok) return null;
    const json = (await response.json()) as { signedURL?: string };
    return json.signedURL ? `${url}/storage/v1${json.signedURL}` : null;
  } catch {
    return null;
  }
}

export async function downloadFromStorage(objectPath: string): Promise<Buffer | null> {
  try {
    const { url, serviceKey, bucket } = getStorageConfig();
    const cleanPath = objectPath.replace(/^\/+/, "");
    const endpoint = `${url}/storage/v1/object/${bucket}/${cleanPath}`;

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
      },
    });
    if (!response.ok) return null;
    return Buffer.from(await response.arrayBuffer());
  } catch {
    return null;
  }
}
