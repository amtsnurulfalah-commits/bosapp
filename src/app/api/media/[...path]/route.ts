import { NextResponse, type NextRequest } from "next/server";
import { hasDatabaseUrl } from "@/lib/db/pool";
import { platformQuery } from "@/lib/db/platform";
import { classifyMediaPath, detectImageContentType } from "@/lib/media-access";
import { checkIsSuperAdmin, getServerSession } from "@/lib/session";
import { downloadFromStorageWithMeta } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function isActiveSchoolAdminForSchool(
  userId: string,
  schoolId: string
): Promise<boolean> {
  if (!hasDatabaseUrl()) return false;
  try {
    const { rows } = await platformQuery<{ role: string; status: string }>(
      ["memberships"],
      `select role, status
       from memberships
       where user_id = $1 and school_id = $2
       limit 1`,
      [userId, schoolId]
    );
    const row = rows[0];
    return Boolean(row && row.role === "school_admin" && row.status === "active");
  } catch {
    return false;
  }
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!Array.isArray(segments) || segments.length === 0) {
    return NextResponse.json({ error: "Path media tidak valid." }, { status: 400 });
  }

  let decodedSegments: string[];
  try {
    decodedSegments = segments.map((seg) => decodeURIComponent(seg));
  } catch {
    return NextResponse.json({ error: "Encoding path tidak valid." }, { status: 400 });
  }

  const rawPath = decodedSegments.join("/");
  const decision = classifyMediaPath(rawPath);

  if (!decision.allowed) {
    return NextResponse.json({ error: "Akses media ditolak." }, { status: 403 });
  }

  if (decision.access === "payment_proof") {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json(
        { error: "Autentikasi diperlukan untuk melihat bukti pembayaran." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const isAdmin = await checkIsSuperAdmin(session.user.id, session.user.email);
    const isOwnerSchoolAdmin = isAdmin
      ? true
      : await isActiveSchoolAdminForSchool(session.user.id, decision.schoolId);

    if (!isOwnerSchoolAdmin) {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin melihat bukti pembayaran ini." },
        { status: 403, headers: { "Cache-Control": "private, no-store" } }
      );
    }
  }

  const file = await downloadFromStorageWithMeta(decision.normalizedPath);
  if (!file) {
    return NextResponse.json({ error: "Berkas gambar tidak ditemukan." }, { status: 404 });
  }

  const contentType = detectImageContentType(file.buffer, decision.contentType);
  const cacheControl =
    decision.access === "payment_proof"
      ? "private, no-store"
      : decision.immutable
        ? "public, max-age=86400, stale-while-revalidate=604800"
        : "public, max-age=60, must-revalidate";

  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(file.buffer.byteLength),
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
