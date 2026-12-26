"use client";

import { useEffect, useRef, useState } from "react";
import {
    Box,
    Button,
    Card,
    CardContent,
    Chip,
    CircularProgress,
    Collapse,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CancelRounded from "@mui/icons-material/CancelRounded";
import HourglassTopRounded from "@mui/icons-material/HourglassTopRounded";
import PlayCircleFilledWhiteRounded from "@mui/icons-material/PlayCircleFilledWhiteRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import RemoveCircleOutlineRounded from "@mui/icons-material/RemoveCircleOutlineRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import ArticleRounded from "@mui/icons-material/ArticleRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import { api } from "@/lib/client";
import type { ChecksPayload } from "@/lib/types";

interface JobLogs {
    name: string;
    htmlUrl: string;
    logs: string;
}

function StatusIcon({ status, conclusion }: { status: string; conclusion: string | null }) {
    if (status === "completed") {
        if (conclusion === "success") return <CheckCircleRounded sx={{ color: "success.main" }} />;
        if (conclusion === "failure" || conclusion === "timed_out" || conclusion === "cancelled")
            return <CancelRounded sx={{ color: "error.main" }} />;
        return <RemoveCircleOutlineRounded sx={{ color: "text.secondary" }} />; // neutral/skipped
    }
    return <HourglassTopRounded sx={{ color: "warning.main" }} />;
}

function LogBlock({ jobs }: { jobs: JobLogs[] }) {
    if (jobs.length === 0) {
        return (
            <Typography variant="body2" sx={{ color: "text.secondary", px: 2, py: 1 }}>
                No failed jobs in this run.
            </Typography>
        );
    }
    return (
        <Stack spacing={1} sx={{ mt: 1 }}>
            {jobs.map((job) => (
                <Box key={job.name}>
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 0.5 }}>
                        <Typography
                            variant="caption"
                            sx={{ fontWeight: 700, color: "onErrorContainer", flex: 1 }}
                        >
                            {job.name}
                        </Typography>
                        <Tooltip title="View job on GitHub">
                            <IconButton size="small" href={job.htmlUrl} target="_blank" rel="noopener noreferrer">
                                <OpenInNewRounded sx={{ fontSize: 14 }} />
                            </IconButton>
                        </Tooltip>
                    </Stack>
                    <Box
                        component="pre"
                        sx={{
                            m: 0,
                            p: 1.5,
                            maxHeight: 300,
                            overflow: "auto",
                            borderRadius: "12px",
                            bgcolor: "surfaceContainerLowest",
                            border: "1px solid",
                            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                            fontSize: 11.5,
                            lineHeight: 1.5,
                            whiteSpace: "pre-wrap",
                            wordBreak: "break-word",
                        }}
                    >
                        {job.logs}
                    </Box>
                </Box>
            ))}
        </Stack>
    );
}

function isFailedWorkflow(r: ChecksPayload["workflowRuns"][number]): boolean {
    return (
        r.status !== "waiting" &&
        r.status !== "action_required" &&
        !!r.conclusion &&
        !["success", "neutral", "skipped", "action_required"].includes(r.conclusion)
    );
}

export default function ChecksTab({
    prNumber,
    checks,
    onRefresh,
}: {
    prNumber: number;
    checks: ChecksPayload | null;
    onRefresh: () => void;
}) {
    const [busy, setBusy] = useState<number | null>(null);
    const [logs, setLogs] = useState<Record<number, JobLogs[] | "loading" | undefined>>({});
    const [checksOpen, setChecksOpen] = useState(true);
    const initializedPr = useRef<number | null>(null);
    const autoFetchedRuns = useRef<Set<number>>(new Set());
    const activePrRef = useRef(prNumber);
    activePrRef.current = prNumber;

    useEffect(() => {
        initializedPr.current = null;
        autoFetchedRuns.current.clear();
        setLogs({});
        setChecksOpen(true);
    }, [prNumber]);

    useEffect(() => {
        if (!checks || initializedPr.current === prNumber) return;
        const hasPendingApproval = checks.workflowRuns.some(
            (r) =>
                r.status === "waiting" ||
                r.status === "action_required" ||
                r.conclusion === "action_required",
        );
        const hasFailedWorkflow = checks.workflowRuns.some(isFailedWorkflow);
        const allPassed =
            checks.checkRuns.length > 0 &&
            !hasPendingApproval &&
            !hasFailedWorkflow &&
            checks.checkRuns.every(
                (r) =>
                    r.status === "completed" &&
                    ["success", "neutral", "skipped"].includes(r.conclusion ?? ""),
            );
        setChecksOpen(!allPassed);
        initializedPr.current = prNumber;
    }, [checks, prNumber]);

    // Automatically fetch and display logs for failing workflow runs.
    useEffect(() => {
        if (!checks) return;
        const toFetch = checks.workflowRuns.filter(
            (r) => isFailedWorkflow(r) && !autoFetchedRuns.current.has(r.id),
        );
        if (toFetch.length === 0) return;

        for (const run of toFetch) {
            autoFetchedRuns.current.add(run.id);
            setLogs((prev) => (prev[run.id] ? prev : { ...prev, [run.id]: "loading" }));
            api<JobLogs[]>(`/api/pr/${prNumber}/checks/logs?runId=${run.id}`)
                .then((jobs) => {
                    if (activePrRef.current !== prNumber) return;
                    setLogs((prev) => ({ ...prev, [run.id]: jobs }));
                })
                .catch(() => {
                    if (activePrRef.current !== prNumber) return;
                    setLogs((prev) => ({
                        ...prev,
                        [run.id]: [{ name: "Logs", htmlUrl: "", logs: "Could not load logs." }],
                    }));
                });
        }
    }, [checks, prNumber]);

    if (!checks) {
        return (
            <Card
                sx={{
                    bgcolor: "surfaceContainerLow",
                    border: "1px solid",
                    borderColor: "outlineVariant",
                    borderRadius: "16px",
                }}
            >
                <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", px: 2, py: 1.5 }}>
                    <CircularProgress size={16} />
                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                        Loading CI checks…
                    </Typography>
                </Stack>
            </Card>
        );
    }

    const act = async (runId: number, action: "approve" | "rerun-failed" | "rerun") => {
        setBusy(runId);
        try {
            await api(`/api/pr/${prNumber}/checks/action`, {
                method: "POST",
                body: JSON.stringify({ runId, action }),
            });
            setTimeout(onRefresh, 1500);
            setTimeout(onRefresh, 4500);
        } finally {
            setBusy(null);
        }
    };

    const toggleLogs = async (runId: number) => {
        if (logs[runId]) {
            setLogs((prev) => ({ ...prev, [runId]: undefined }));
            return;
        }
        setLogs((prev) => ({ ...prev, [runId]: "loading" }));
        try {
            const jobs = await api<JobLogs[]>(`/api/pr/${prNumber}/checks/logs?runId=${runId}`);
            setLogs((prev) => ({ ...prev, [runId]: jobs }));
        } catch {
            setLogs((prev) => ({
                ...prev,
                [runId]: [{ name: "Logs", htmlUrl: "", logs: "Could not load logs." }],
            }));
        }
    };

    const pendingApproval = checks.workflowRuns.filter(
        (r) =>
            r.status === "waiting" ||
            r.status === "action_required" ||
            r.conclusion === "action_required",
    );
    const failedRuns = checks.workflowRuns.filter(isFailedWorkflow);

    const passedCount = checks.checkRuns.filter(
        (r) =>
            r.status === "completed" &&
            ["success", "neutral", "skipped"].includes(r.conclusion ?? ""),
    ).length;
    const anyFailed = checks.checkRuns.some(
        (r) =>
            r.status === "completed" &&
            r.conclusion &&
            !["success", "neutral", "skipped"].includes(r.conclusion),
    );
    const allPassed =
        checks.checkRuns.length > 0 &&
        pendingApproval.length === 0 &&
        failedRuns.length === 0 &&
        passedCount === checks.checkRuns.length;

    return (
        <Stack spacing={1.5}>
            {/* Runs awaiting maintainer approval */}
            {pendingApproval.length > 0 && (
                <Card
                    sx={{
                        bgcolor: "tertiaryContainer",
                        border: "1px solid",
                        borderColor: "outlineVariant",
                        borderRadius: "16px",
                    }}
                >
                    <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
                        <Typography variant="subtitle2" sx={{ color: "onTertiaryContainer", fontWeight: 700, mb: 0.25 }}>
                            {pendingApproval.length} workflow
                            {pendingApproval.length > 1 ? "s" : ""} waiting for approval
                        </Typography>
                        <Typography variant="caption" sx={{ display: "block", color: "onTertiaryContainer", opacity: 0.85, mb: 1.5 }}>
                            GitHub holds CI from first-time contributors until a maintainer approves it.
                        </Typography>
                        <Stack spacing={1}>
                            {pendingApproval.map((run) => (
                                <Stack
                                    key={run.id}
                                    direction="row"
                                    spacing={1.25}
                                    sx={{
                                        alignItems: "center",
                                        bgcolor: "surfaceContainerLow",
                                        borderRadius: "12px",
                                        px: 1.5,
                                        py: 0.875,
                                    }}
                                >
                                    <Typography variant="body2" sx={{ flex: 1, fontWeight: 600 }}>
                                        {run.name}
                                    </Typography>
                                    <Button
                                        variant="contained"
                                        size="small"
                                        disabled={busy === run.id}
                                        startIcon={
                                            busy === run.id ? (
                                                <CircularProgress size={14} color="inherit" />
                                            ) : (
                                                <PlayCircleFilledWhiteRounded />
                                            )
                                        }
                                        onClick={() => act(run.id, "approve")}
                                    >
                                        Approve & run
                                    </Button>
                                    <Tooltip title="View on GitHub">
                                        <IconButton size="small" href={run.htmlUrl} target="_blank" rel="noopener noreferrer">
                                            <OpenInNewRounded fontSize="small" />
                                        </IconButton>
                                    </Tooltip>
                                </Stack>
                            ))}
                        </Stack>
                    </CardContent>
                </Card>
            )}

            {/* Check runs */}
            <Card
                sx={{
                    bgcolor: "surfaceContainerLow",
                    border: "1px solid",
                    borderColor: "outlineVariant",
                    borderRadius: "16px",
                }}
            >
                <CardContent sx={{ px: 2, py: 1.5, "&:last-child": { pb: 1.5 } }}>
                    <Stack
                        direction="row"
                        spacing={1}
                        onClick={() => setChecksOpen((o) => !o)}
                        sx={{
                            alignItems: "center",
                            cursor: "pointer",
                            userSelect: "none",
                            color: "text.secondary",
                            "&:hover": { color: "text.primary" },
                        }}
                    >
                        <Typography variant="subtitle2" sx={{ color: "inherit", fontWeight: 700, flex: 1 }}>
                            CI checks
                        </Typography>
                        {checks.checkRuns.length > 0 && (
                            <Chip
                                size="small"
                                label={`${passedCount}/${checks.checkRuns.length}`}
                                sx={{
                                    fontWeight: 700,
                                    height: 22,
                                    bgcolor: allPassed
                                        ? "successContainer"
                                        : anyFailed
                                          ? "errorContainer"
                                          : "surfaceContainerHigh",
                                    color: allPassed
                                        ? "onSuccessContainer"
                                        : anyFailed
                                          ? "onErrorContainer"
                                          : "text.secondary",
                                }}
                            />
                        )}
                        <Button
                            variant="text"
                            size="small"
                            onClick={(e) => {
                                e.stopPropagation();
                                onRefresh();
                            }}
                            sx={{ minHeight: 26, px: 1, fontSize: 12 }}
                        >
                            Refresh
                        </Button>
                        <ExpandMoreRounded
                            fontSize="small"
                            sx={{
                                transform: checksOpen ? "rotate(180deg)" : "none",
                                transition: "transform 200ms",
                            }}
                        />
                    </Stack>
                    <Collapse in={checksOpen}>
                        <Box sx={{ pt: 1 }}>
                            {checks.checkRuns.length === 0 ? (
                                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                    No check runs on the head commit yet.
                                </Typography>
                            ) : (
                                <Stack spacing={0.25}>
                                    {checks.checkRuns.map((run) => (
                                        <Stack
                                            key={run.id}
                                            direction="row"
                                            spacing={1.25}
                                            sx={{ alignItems: "center", px: 0.75, py: 0.5, borderRadius: "10px" }}
                                        >
                                            <StatusIcon status={run.status} conclusion={run.conclusion} />
                                            <Typography variant="body2" sx={{ flex: 1, fontWeight: 550 }}>
                                                {run.name}
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                                {run.status === "completed"
                                                    ? run.conclusion
                                                    : run.status.replace("_", " ")}
                                            </Typography>
                                            <Tooltip title="View on GitHub">
                                                <IconButton size="small" href={run.htmlUrl} target="_blank" rel="noopener noreferrer">
                                                    <OpenInNewRounded fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                    ))}
                                </Stack>
                            )}
                        </Box>
                    </Collapse>
                </CardContent>
            </Card>

            {/* Failed workflow runs with logs */}
            {failedRuns.length > 0 && (
                <Card
                    sx={{
                        bgcolor: "surfaceContainerLow",
                        border: "1px solid",
                        borderColor: "outlineVariant",
                        borderRadius: "16px",
                    }}
                >
                    <CardContent sx={{ px: 2, py: 1.5, "&:last-child": { pb: 1.5 } }}>
                        <Typography variant="subtitle2" sx={{ color: "text.secondary", fontWeight: 700, mb: 1 }}>
                            Failed runs
                        </Typography>
                        <Stack spacing={1}>
                            {failedRuns.map((run) => {
                                const state = logs[run.id];
                                const open = state !== undefined;
                                return (
                                    <Box
                                        key={run.id}
                                        sx={{
                                            bgcolor: "errorContainer",
                                            borderRadius: "12px",
                                            px: 1.5,
                                            py: 1,
                                        }}
                                    >
                                        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                                            <Typography
                                                variant="body2"
                                                sx={{ flex: 1, fontWeight: 600, color: "onErrorContainer" }}
                                            >
                                                {run.name}
                                            </Typography>
                                            <Button
                                                size="small"
                                                variant="tonal"
                                                startIcon={
                                                    state === "loading" ? (
                                                        <CircularProgress size={14} color="inherit" />
                                                    ) : (
                                                        <ArticleRounded />
                                                    )
                                                }
                                                disabled={state === "loading"}
                                                onClick={() => toggleLogs(run.id)}
                                            >
                                                {open && state !== "loading" ? "Hide logs" : "View logs"}
                                            </Button>
                                            <Button
                                                size="small"
                                                variant="tonal"
                                                disabled={busy === run.id}
                                                startIcon={
                                                    busy === run.id ? (
                                                        <CircularProgress size={14} color="inherit" />
                                                    ) : (
                                                        <RestartAltRounded />
                                                    )
                                                }
                                                onClick={() => act(run.id, "rerun-failed")}
                                            >
                                                Rerun
                                            </Button>
                                            <Tooltip title="View on GitHub">
                                                <IconButton size="small" href={run.htmlUrl} target="_blank" rel="noopener noreferrer">
                                                    <OpenInNewRounded fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                        {state === "loading" && (
                                            <Stack direction="row" spacing={1} sx={{ alignItems: "center", pt: 1 }}>
                                                <CircularProgress size={14} sx={{ color: "onErrorContainer" }} />
                                                <Typography variant="caption" sx={{ color: "onErrorContainer", opacity: 0.85 }}>
                                                    Loading failing job logs…
                                                </Typography>
                                            </Stack>
                                        )}
                                        <Collapse in={open && state !== "loading"}>
                                            {state !== "loading" && state ? <LogBlock jobs={state} /> : null}
                                        </Collapse>
                                    </Box>
                                );
                            })}
                        </Stack>
                    </CardContent>
                </Card>
            )}
        </Stack>
    );
}
