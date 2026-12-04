import type { Request, RequestHandler } from "express";

/**
 * Security headers without an extra dependency. The content-security-policy is
 * only sent in production: the Vite dev server needs inline scripts and websockets.
 */
export function securityHeaders(): RequestHandler {
  const isProduction = process.env.NODE_ENV === "production";
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self' https:",
    "object-src 'none'",
  ].join("; ");

  return (req, res, next) => {
    res.removeHeader("X-Powered-By");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    if (isProduction) {
      res.setHeader("Strict-Transport-Security", "max-age=15552000; includeSubDomains");
      if (!req.path.startsWith("/api")) res.setHeader("Content-Security-Policy", csp);
    }
    next();
  };
}

/**
 * Fixed-window rate limiter kept in memory (one process). Enough to stop
 * credential stuffing and form floods; swap for a shared store if the app is scaled out.
 */
export function rateLimit(options: { windowMs: number; max: number; name: string; message?: string }): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();
  const message = options.message ?? "Too many requests. Please wait a few minutes and try again.";

  const sweep = () => {
    const now = Date.now();
    for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
  };
  setInterval(sweep, options.windowMs).unref();

  // Local test runs hammer the same address from one machine; never honoured in production.
  const disabled = process.env.NODE_ENV !== "production" && process.env.RATE_LIMIT_OFF === "1";

  return (req, res, next) => {
    if (disabled) return next();
    const key = `${options.name}:${clientIp(req)}`;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + options.windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    res.setHeader("RateLimit-Limit", String(options.max));
    res.setHeader("RateLimit-Remaining", String(Math.max(0, options.max - entry.count)));
    if (entry.count > options.max) {
      res.setHeader("Retry-After", String(Math.ceil((entry.resetAt - now) / 1000)));
      return res.status(429).json({ message });
    }
    next();
  };
}

function clientIp(req: Request): string {
  return req.ip || req.socket.remoteAddress || "unknown";
}

const minutes = (n: number) => n * 60 * 1000;

/** Sign-in and password flows: 10 attempts per 15 minutes per address. */
export const authLimiter = rateLimit({ windowMs: minutes(15), max: 10, name: "auth", message: "Too many attempts. Please wait 15 minutes and try again." });
/** Account creation and password-reset emails: 5 per hour per address. */
export const emailLimiter = rateLimit({ windowMs: minutes(60), max: 5, name: "email", message: "Too many requests from this connection. Please try again in an hour." });
/** Claim submissions: 10 per hour per address (families submit a few in a row). */
export const claimLimiter = rateLimit({ windowMs: minutes(60), max: 10, name: "claims", message: "Too many claims from this connection. Please try again later or contact us." });
/** Costly lookups (flight data, boarding-pass reading, chatbot): 30 per 10 minutes. */
export const lookupLimiter = rateLimit({ windowMs: minutes(10), max: 30, name: "lookup" });
