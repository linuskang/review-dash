import { NextResponse } from "next/server";
import { withAuth } from "@/lib/api";
import { validatePreviewUrl } from "@/lib/preview";

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 40;

interface CachedShot {
    bytes: ArrayBuffer;
    contentType: string;
    expiresAt: number;
}

const shotCache = new Map<string, CachedShot>();

function getCached(key: string): CachedShot | null {
    const entry = shotCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
        shotCache.delete(key);
        return null;
    }
    return entry;
}

function setCached(key: string, bytes: ArrayBuffer, contentType: string) {
    if (shotCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = shotCache.keys().next().value;
        if (oldestKey) shotCache.delete(oldestKey);
    }
    shotCache.set(key, { bytes, contentType, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function captureWithCloudflare(
    targetUrl: string,
    accountId: string,
    apiToken: string,
): Promise<{ bytes: ArrayBuffer; contentType: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30_000);
    try {
        const res = await fetch(
            `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/browser-rendering/screenshot`,
            {
                method: "POST",
                signal: controller.signal,
                headers: {
                    Authorization: `Bearer ${apiToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    url: targetUrl,
                    viewport: { width: 1280, height: 800 },
                    gotoOptions: { waitUntil: "networkidle2", timeout: 20_000 },
                    screenshotOptions: {
                        type: "webp",
                        quality: 85,
                        fullPage: true,
                    },
                }),
            },
        );
        if (!res.ok) {
            const text = await res.text().catch(() => "");
            throw new Error(`Cloudflare Browser Rendering failed (${res.status}): ${text.slice(0, 200)}`);
        }
        const bytes = await res.arrayBuffer();
        const contentType = res.headers.get("content-type") || "image/webp";
        return { bytes, contentType };
    } finally {
        clearTimeout(timer);
    }
}

async function captureWithThumIo(
    targetUrl: string,
): Promise<{ bytes: ArrayBuffer; contentType: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
        const endpoint = `https://image.thum.io/get/width/1280/crop/1800/noanimate/${encodeURI(targetUrl)}`;
        const res = await fetch(endpoint, {
            signal: controller.signal,
            headers: {
                "User-Agent": "is-a-dev-review-dash/1.0 (+https://is-a.dev)",
                Accept: "image/webp,image/png,image/*;q=0.8",
            },
        });
        if (!res.ok) {
            throw new Error(`Screenshot service failed (${res.status})`);
        }
        const contentType = res.headers.get("content-type") || "image/png";
        if (!contentType.startsWith("image/")) {
            throw new Error("Screenshot service did not return an image");
        }
        const bytes = await res.arrayBuffer();
        return { bytes, contentType };
    } finally {
        clearTimeout(timer);
    }
}

/**
 * GET /api/preview/screenshot?url=...&refresh=1
 * Captures a rendered screenshot of the target URL using Cloudflare Browser Rendering
 * (when CF_ACCOUNT_ID + CF_API_TOKEN are set) or falls back to thum.io.
 */
export const GET = withAuth(async (req) => {
    const searchParams = new URL(req.url).searchParams;
    const rawUrl = searchParams.get("url");
    const refresh = searchParams.get("refresh") === "1";

    const parsed = validatePreviewUrl(rawUrl);
    if (!parsed) {
        return NextResponse.json({ error: "invalid_url" }, { status: 400 });
    }

    const targetUrl = parsed.toString();
    if (!refresh) {
        const cached = getCached(targetUrl);
        if (cached) {
            return new Response(cached.bytes, {
                status: 200,
                headers: {
                    "Content-Type": cached.contentType,
                    "Cache-Control": "private, max-age=300",
                    "X-Preview-Cache": "HIT",
                },
            });
        }
    }

    const accountId = process.env.CF_ACCOUNT_ID?.trim();
    const apiToken = process.env.CF_API_TOKEN?.trim();

    try {
        const shot =
            accountId && apiToken
                ? await captureWithCloudflare(targetUrl, accountId, apiToken)
                : await captureWithThumIo(targetUrl);

        setCached(targetUrl, shot.bytes, shot.contentType);
        return new Response(shot.bytes, {
            status: 200,
            headers: {
                "Content-Type": shot.contentType,
                "Cache-Control": "private, max-age=300",
                "X-Preview-Cache": "MISS",
            },
        });
    } catch (e) {
        return NextResponse.json(
            { error: e instanceof Error ? e.message : "screenshot_failed" },
            { status: 502 },
        );
    }
});
