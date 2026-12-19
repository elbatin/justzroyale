/**
 * HTTP Router — Convex HTTP Actions
 *
 * Güvenlik önlemleri:
 *  - İzin verilen origin whitelist (CORS)
 *  - Security response headers (CSP, HSTS, X-Frame-Options …)
 *  - OPTIONS preflight desteği
 */

import { httpActionGeneric, httpRouter } from "convex/server";

// ─── İzin verilen origin'ler ─────────────────────────────────────────────────
// Production URL'ini buraya ekle
const ALLOWED_ORIGINS: string[] = [
  "https://justzroyale.vercel.app",
  "https://justzroyale.com",
  "https://www.justzroyale.com",
  // Geliştirme ortamları
  "http://localhost:5173",
  "http://localhost:4173",
];

function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.includes(origin);
}

/** Tüm HTTP yanıtlarına eklenecek güvenlik başlıkları */
function buildSecurityHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    // ── XSS & injection koruması ────────────────────────────────────────────
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Permitted-Cross-Domain-Policies": "none",

    // ── HTTPS zorunluluğu (1 yıl) ───────────────────────────────────────────
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",

    // ── Content Security Policy ──────────────────────────────────────────────
    "Content-Security-Policy": [
      "default-src 'none'",
      // *.convex.cloud tek etiket eşleşir; deployment host'ları *.region.convex.cloud
      "connect-src 'self' https://*.convex.cloud wss://*.convex.cloud https://*.convex.site wss://*.convex.site https://*.eu-west-1.convex.cloud wss://*.eu-west-1.convex.cloud https://*.eu-west-1.convex.site wss://*.eu-west-1.convex.site https://*.us-east-1.convex.cloud wss://*.us-east-1.convex.cloud https://*.us-east-1.convex.site wss://*.us-east-1.convex.site https://*.eu-central-1.convex.cloud wss://*.eu-central-1.convex.cloud https://*.eu-central-1.convex.site wss://*.eu-central-1.convex.site https://*.ap-southeast-1.convex.cloud wss://*.ap-southeast-1.convex.cloud https://*.ap-southeast-1.convex.site wss://*.ap-southeast-1.convex.site",
      "script-src 'none'",
      "style-src 'none'",
      "img-src 'none'",
      "frame-ancestors 'none'",
    ].join("; "),

    // ── Sunucu bilgisini gizle ───────────────────────────────────────────────
    "Server": "justzroyale",
  };

  // CORS — yalnızca whitelist'teki origin'lere izin ver
  if (origin && isOriginAllowed(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] =
      "Content-Type, Authorization, X-Requested-With";
    headers["Access-Control-Max-Age"] = "86400";
  }

  return headers;
}

const http = httpRouter();

// ─── OPTIONS preflight handler (tüm path'ler için) ───────────────────────────
http.route({
  pathPrefix: "/",
  method: "OPTIONS",
  handler: httpActionGeneric(async (_ctx, request) => {
    const origin = request.headers.get("origin");
    if (!isOriginAllowed(origin)) {
      return new Response(null, { status: 403 });
    }
    return new Response(null, {
      status: 204,
      headers: buildSecurityHeaders(origin),
    });
  }),
});

export default http;
