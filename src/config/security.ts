/** Static CSP keeps Cache Components compatible; no per-request nonce is added to cached HTML. */
export function securityHeaders(supabaseUrl: string | undefined, development: boolean, reportOnly = false) {
  const origin = supabaseUrl ? new URL(supabaseUrl).origin : "";
  const websocket = origin.replace(/^https:/, "wss:").replace(/^http:/, "ws:");
  const csp = [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'", "form-action 'self'",
    `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'", "font-src 'self' data:",
    `img-src 'self' data: blob: ${origin}`, `connect-src 'self' ${origin} ${websocket}${development ? " ws: wss:" : ""}`,
  ].join("; ");
  return [
    { key: reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" }, { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    ...(!development ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
  ];
}
