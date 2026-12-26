import { isPositiveInt, withAuth, readJson, pass } from "@/lib/api";
import { gh } from "@/lib/github";

const BATCH_SIZE = 10;

/**
 * Approve multiple workflow runs awaiting maintainer approval.
 * Body: { runIds: number[] }
 */
export const POST = withAuth(async (req, { session, repo }) => {
    const { runIds } = await readJson(req);
    if (!Array.isArray(runIds) || runIds.length === 0) {
        return Response.json({ error: "invalid_request" }, { status: 400 });
    }

    const uniqueIds = Array.from(
        new Set(
            runIds
                .filter((id) => isPositiveInt(id))
                .map((id) => Number(id)),
        ),
    );
    if (uniqueIds.length === 0) {
        return Response.json({ error: "invalid_request" }, { status: 400 });
    }

    const approved: number[] = [];
    const failed: { runId: number; error: string }[] = [];

    for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
        const chunk = uniqueIds.slice(i, i + BATCH_SIZE);
        await Promise.all(
            chunk.map(async (runId) => {
                const runPath = `/repos/${repo}/actions/runs/${runId}`;
                let res = await gh(session.token, `${runPath}/approve`, { method: "POST" });
                // Fall back to /rerun if /approve is rejected (e.g. run already approved or a different gate).
                if (!res.ok) {
                    const fallback = await gh(session.token, `${runPath}/rerun`, { method: "POST" });
                    if (fallback.ok) res = fallback;
                }
                if (res.ok) {
                    approved.push(runId);
                } else {
                    const msg =
                        (res.data as { message?: string } | null)?.message ??
                        `HTTP ${res.status}`;
                    failed.push({ runId, error: msg });
                }
            }),
        );
    }

    return pass({ status: 200, data: { approved, failed } });
});
