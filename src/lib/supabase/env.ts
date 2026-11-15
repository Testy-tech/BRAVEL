// NEXT_PUBLIC_* values must be referenced literally so Next.js can inline them in client code.

export function getSupabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL. Add it to .env.local.");
  if (new URL(value).pathname.replace(/\/+$/, "") !== "") {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL must be the project URL only (https://<project-ref>.supabase.co), without a path such as /rest/v1.",
    );
  }
  return value.replace(/\/+$/, "");
}

export function getSupabaseAnonKey(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!value) throw new Error("Missing NEXT_PUBLIC_SUPABASE_ANON_KEY. Add it to .env.local.");
  return value;
}

export function getSiteUrl(): string {
  const value = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return value.replace(/\/+$/, "");
}
