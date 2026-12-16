import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

interface EnvEntry {
  key: string;
  value: string;
  source: "generated" | "default" | "existing" | "placeholder";
  provider?: string;
}

const PROJECT_ROOT = process.cwd();
const ENV_LOCAL_PATH = path.join(PROJECT_ROOT, ".env.local");

function parseArgs(argv: string[]) {
  const args = new Set(argv);
  const targetIdx = argv.indexOf("--target");
  const target =
    targetIdx !== -1 && argv[targetIdx + 1] === "prod" ? "prod" : "dev";
  return {
    target,
    force: args.has("--force"),
    checkOnly: args.has("--check"),
  };
}

function parseEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8");
  const map: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    map[key] = value;
  }
  return map;
}

function isPlaceholder(val: string | undefined): boolean {
  if (!val) return true;
  const v = val.trim();
  if (!v) return true;
  return (
    v.startsWith("your-") ||
    v.startsWith("ganti-") ||
    v.includes("<project-ref>") ||
    v.includes("<password>") ||
    v === "admin@example.id"
  );
}

function generateAuthSecret(): string {
  // 48 byte acak -> 64 karakter base64url (jauh di atas syarat minimal 32 karakter)
  return crypto.randomBytes(48).toString("base64url");
}

function runCheck(envMap: Record<string, string>) {
  const requiredKeys = [
    "NEXT_PUBLIC_APP_URL",
    "AUTH_SECRET",
    "AUTH_GOOGLE_ID",
    "AUTH_GOOGLE_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "SUPER_ADMIN_EMAILS",
    "GMAIL_CLIENT_ID",
    "GMAIL_CLIENT_SECRET",
    "GMAIL_REFRESH_TOKEN",
    "MAIL_FROM",
    "DATABASE_URL",
    "SUPABASE_URL",
    "SUPABASE_ANON_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_STORAGE_BUCKET",
    "NEXT_PUBLIC_SUPABASE_URL",
  ];

  console.log("\n=== Pemeriksaan Environment BOSAPP (.env.local) ===");
  let missingCount = 0;
  for (const key of requiredKeys) {
    const val = envMap[key];
    const ok = !isPlaceholder(val);
    if (!ok) missingCount++;
    const status = ok ? "[SIAP]       " : "[PERLU DIISI]";
    console.log(`${status} ${key}`);
  }

  if (
    envMap.AUTH_SECRET &&
    !isPlaceholder(envMap.AUTH_SECRET) &&
    envMap.AUTH_SECRET.length < 32
  ) {
    console.log("[PERINGATAN]  AUTH_SECRET kurang dari 32 karakter!");
    missingCount++;
  }

  if (
    envMap.AUTH_GOOGLE_ID &&
    envMap.GMAIL_CLIENT_ID &&
    !isPlaceholder(envMap.AUTH_GOOGLE_ID) &&
    envMap.AUTH_GOOGLE_ID === envMap.GMAIL_CLIENT_ID
  ) {
    console.log(
      "[PERINGATAN]  AUTH_GOOGLE_ID dan GMAIL_CLIENT_ID sama! Wajib 2 OAuth client terpisah [I44]."
    );
    missingCount++;
  }

  console.log(
    `\nRingkasan: ${requiredKeys.length - missingCount}/${requiredKeys.length} variabel siap.`
  );
  if (missingCount > 0) {
    console.log(
      "Lengkapi variabel bertanda [PERLU DIISI] di .env.local (atau Vercel Environment Variables)."
    );
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const existing = parseEnvFile(ENV_LOCAL_PATH);

  if (opts.checkOnly) {
    runCheck(existing);
    return;
  }

  const pick = (
    key: string,
    fallback: string,
    kind: "generated" | "default" | "placeholder",
    provider?: string
  ): EnvEntry => {
    const cur = existing[key];
    if (!opts.force && cur && !isPlaceholder(cur)) {
      return { key, value: cur, source: "existing", provider };
    }
    return { key, value: fallback, source: kind, provider };
  };

  const appUrl =
    opts.target === "prod" ? "https://bosapp.vercel.app" : "http://localhost:3000";

  const authSecretEntry = pick("AUTH_SECRET", generateAuthSecret(), "generated");
  const appUrlEntry = pick("NEXT_PUBLIC_APP_URL", appUrl, "default");

  const authGoogleId = pick(
    "AUTH_GOOGLE_ID",
    "your-login-oauth-client-id.apps.googleusercontent.com",
    "placeholder",
    "Google Cloud Console (OAuth Login)"
  );
  const authGoogleSecret = pick(
    "AUTH_GOOGLE_SECRET",
    "your-login-oauth-client-secret",
    "placeholder",
    "Google Cloud Console (OAuth Login)"
  );

  const supabaseUrl = pick(
    "SUPABASE_URL",
    "https://<project-ref>.supabase.co",
    "placeholder",
    "Supabase Project Settings -> API"
  );

  const entries: EnvEntry[] = [
    appUrlEntry,
    authSecretEntry,
    authGoogleId,
    authGoogleSecret,
    {
      key: "GOOGLE_CLIENT_ID",
      value: authGoogleId.value,
      source: authGoogleId.source,
      provider: authGoogleId.provider,
    },
    {
      key: "GOOGLE_CLIENT_SECRET",
      value: authGoogleSecret.value,
      source: authGoogleSecret.source,
      provider: authGoogleSecret.provider,
    },
    pick(
      "SUPER_ADMIN_EMAILS",
      "admin@example.id",
      "placeholder",
      "Email Google Super Admin Anda"
    ),
    pick(
      "GMAIL_CLIENT_ID",
      "your-gmail-oauth-client-id.apps.googleusercontent.com",
      "placeholder",
      "Google Cloud Console (OAuth Gmail API terpisah)"
    ),
    pick(
      "GMAIL_CLIENT_SECRET",
      "your-gmail-oauth-client-secret",
      "placeholder",
      "Google Cloud Console (OAuth Gmail API terpisah)"
    ),
    pick(
      "GMAIL_REFRESH_TOKEN",
      "your-gmail-refresh-token",
      "placeholder",
      "Google OAuth Playground (scope gmail.send)"
    ),
    pick(
      "MAIL_FROM",
      "bosapp.notif@gmail.com",
      "default",
      "Alamat Gmail khusus platform"
    ),
    pick(
      "DATABASE_URL",
      "postgresql://postgres.<project-ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true",
      "placeholder",
      "Supabase -> Connect -> Transaction pooler (port 6543)"
    ),
    supabaseUrl,
    pick(
      "SUPABASE_ANON_KEY",
      "your-supabase-anon-key",
      "placeholder",
      "Supabase Project Settings -> API"
    ),
    pick(
      "SUPABASE_SERVICE_ROLE_KEY",
      "your-supabase-service-role-key",
      "placeholder",
      "Supabase Project Settings -> API (server-only)"
    ),
    pick("SUPABASE_STORAGE_BUCKET", "bosapp", "default"),
    {
      key: "NEXT_PUBLIC_SUPABASE_URL",
      value: supabaseUrl.value,
      source: supabaseUrl.source,
      provider: supabaseUrl.provider,
    },
  ];

  const lines = [
    "# =====================================================================",
    `# BOSAPP .env.local (target: ${opts.target}) — dibuat oleh scripts/generate-env.mts`,
    "# Berkas ini diabaikan oleh .gitignore. JANGAN commit ke repositori.",
    "# =====================================================================",
    "",
    ...entries.map((e) => `${e.key}=${e.value}`),
    "",
  ];

  fs.writeFileSync(ENV_LOCAL_PATH, lines.join("\n"), { encoding: "utf8", mode: 0o600 });

  console.log(`\nBerhasil menulis ${ENV_LOCAL_PATH} (target: ${opts.target}).\n`);
  console.log("Status per variabel:");
  for (const e of entries) {
    const tag =
      e.source === "generated"
        ? "[DIGENERATE] "
        : e.source === "default"
          ? "[DEFAULT]    "
          : e.source === "existing"
            ? "[DIPERTAHANKAN]"
            : "[PERLU DIISI]";
    const extra = e.source === "placeholder" && e.provider ? ` -> ${e.provider}` : "";
    console.log(`${tag} ${e.key}${extra}`);
  }
  console.log(
    "\nCatatan: Kredensial eksternal (Google OAuth, Gmail API, Supabase) tidak dapat digenerate lokal dan harus disalin dari dashboard layanan terkait."
  );
  console.log("Jalankan `npm run env:check` setelah melengkapi .env.local untuk memverifikasi.\n");
}

main();
