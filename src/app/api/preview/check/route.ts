import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { getFrameBlockReason, validatePreviewUrl } from "@/lib/preview";

const TIMEOUT_MS = 6000;

async function probeUrl(url: string, method: "HEAD" | "GET"): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
        return await fetch(url, {
            method,
            redirect: "follow",
            signal: controller.signal,
            headers: {
                "User-Agent": "is-a-dev-review-dash/1.0 (+https://is-a.dev)",
                Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
            },
        });
    } finally {
        clearTimeout(timer);
    }
}

/**
 * GET /api/preview/check?url=...
 * Probes the target URL's headers to detect iframe-blocking (X-Frame-Options / CSP frame-ancestors)
 * and HTTP reachability before deciding whether to show a live iframe or a screenshot.
 */
export const GET = withAuth(async (req) => {
    const rawUrl = new URL(req.url).searchParams.get("url");
    const parsed = validatePreviewUrl(rawUrl);
    if (!parsed) {
        return NextResponse.json({ error: "invalid_url" }, { status: 400 });
    }

    const hasCfScreenshot = Boolean(process.env.CF_ACCOUNT_ID && process.env.CF_API_TOKEN);

    // Plain HTTP pages are blocked as mixed content inside HTTPS iframes.
    if (parsed.protocol === "http:") {
        return NextResponse.json({
            ok: true,
            status: null,
            finalUrl: parsed.toString(),
            frameBlocked: true,
            reason: "Plain HTTP (blocked in HTTPS iframe)",
            hasCfScreenshot,
        });
    }

    try {
        let res = await probeUrl(parsed.toString(), "HEAD");
        // Some servers reject HEAD or omit security headers on HEAD; retry with GET.
        if (res.status === 405 || res.status === 501 || res.status === 403) {
            res = await probeUrl(parsed.toString(), "GET");
            await res.body?.cancel().catch(() => {});
        }

        const reason = getFrameBlockReason(res.headers);
        return NextResponse.json({
            ok: res.status >= 200 && res.status < 400,
            status: res.status,
            finalUrl: res.url || parsed.toString(),
            frameBlocked: Boolean(reason),
            reason,
            hasCfScreenshot,
        });
    } catch {
        return NextResponse.json({
            ok: false,
            status: null,
            finalUrl: parsed.toString(),
            frameBlocked: true,
            reason: "Could not reach site",
            hasCfScreenshot,
        });
    }
});
