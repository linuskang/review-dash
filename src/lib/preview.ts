/**
 * SSRF-safe URL validation and frame-blocking header inspection for website previews.
 */

const PRIVATE_IPV4 = [
    /^0\./,
    /^10\./,
    /^127\./,
    /^169\.254\./,
    /^172\.(1[6-9]|2\d|3[01])\./,
    /^192\.168\./,
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./,
];

export function validatePreviewUrl(raw: string | null): URL | null {
    if (!raw || raw.length > 2048) return null;
    let url: URL;
    try {
        url = new URL(raw);
    } catch {
        return null;
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;

    const host = url.hostname.toLowerCase();
    if (
        !host ||
        host === "localhost" ||
        host.endsWith(".localhost") ||
        host.endsWith(".local") ||
        host.endsWith(".internal") ||
        host === "::1" ||
        host === "[::1]" ||
        host.startsWith("[fc") ||
        host.startsWith("[fd") ||
        host.startsWith("[fe80:")
    ) {
        return null;
    }
    if (PRIVATE_IPV4.some((re) => re.test(host))) return null;

    return url;
}

/**
 * Inspect response headers to determine whether browsers will block embedding this URL in an iframe.
 * Returns a short human-readable reason if blocked, or null if framing appears allowed.
 */
export function getFrameBlockReason(headers: Headers): string | null {
    const xfo = headers.get("x-frame-options")?.trim();
    if (xfo) {
        const upper = xfo.toUpperCase();
        if (upper.includes("DENY")) return "X-Frame-Options: DENY";
        if (upper.includes("SAMEORIGIN")) return "X-Frame-Options: SAMEORIGIN";
        if (upper.includes("ALLOW-FROM")) return `X-Frame-Options: ${xfo}`;
    }

    const csp = headers.get("content-security-policy");
    if (csp) {
        const match = csp.match(/(?:^|;)\s*frame-ancestors\s+([^;]+)/i);
        if (match) {
            const value = match[1].trim();
            const tokens = value.split(/\s+/).map((t) => t.toLowerCase());
            if (!tokens.includes("*")) {
                return `CSP frame-ancestors ${value}`;
            }
        }
    }

    return null;
}
