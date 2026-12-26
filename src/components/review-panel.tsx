"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
    Alert,
    Avatar,
    Box,
    Button,
    Card,
    Chip,
    Collapse,
    Divider,
    Link,
    Skeleton,
    Stack,
    Typography,
} from "@mui/material";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import LocalOfferRounded from "@mui/icons-material/LocalOfferRounded";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CancelRounded from "@mui/icons-material/CancelRounded";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import { api, timeAgo } from "@/lib/client";
import { checkPrOwner, parsePrBody } from "@/lib/parse";
import LabelChip from "./label-chip";
import LabelsDialog from "./labels-dialog";
import FilesTab from "./files-tab";
import ChecksTab from "./checks-tab";
import CommentsTab from "./comments-tab";
import ActionBar from "./action-bar";
import Markdown from "./markdown";
import type {
    ChecksPayload,
    PrComment,
    PrDetail,
    PrEvent,
    PrFile,
    PrLabel,
    QueuePr,
} from "@/lib/types";

type Notify = (message: string, severity?: "success" | "error" | "info") => void;

function summarizeChecks(payload: ChecksPayload): NonNullable<QueuePr["checks"]> {
    const runs = payload.checkRuns;
    const awaitingApproval = payload.workflowRuns.filter(
        (r) =>
            r.status === "waiting" ||
            r.status === "action_required" ||
            r.conclusion === "action_required",
    ).length;
    const hasTests = runs.some((r) => r.name === "Tests");
    const extraPending = !hasTests && (runs.length > 0 || awaitingApproval > 0) ? 1 : 0;

    const passed = runs.filter(
        (r) =>
            r.status === "completed" &&
            ["success", "neutral", "skipped"].includes(r.conclusion ?? ""),
    ).length;
    const failed = runs.filter(
        (r) =>
            r.status === "completed" &&
            !!r.conclusion &&
            !["success", "neutral", "skipped"].includes(r.conclusion),
    ).length;
    const pending = runs.filter((r) => r.status !== "completed").length + extraPending;

    return {
        total: runs.length + extraPending,
        passed,
        failed,
        pending,
    };
}

function StatusPill({
    label,
    ok,
}: {
    label: string;
    ok: boolean | null;
}) {
    const color =
        ok === null
            ? "surfaceContainerHigh"
            : ok
              ? "successContainer"
              : "errorContainer";
    const textColor =
        ok === null
            ? "onSurfaceVariant"
            : ok
              ? "onSuccessContainer"
              : "onErrorContainer";
    const Icon = ok === null ? HelpOutlineRounded : ok ? CheckCircleRounded : CancelRounded;
    return (
        <Chip
            size="small"
            icon={<Icon sx={{ fontSize: 14 }} />}
            label={label}
            sx={{
                bgcolor: color,
                color: textColor,
                fontWeight: 600,
                height: 26,
                borderRadius: "999px",
                "& .MuiChip-icon": { color: textColor },
            }}
        />
    );
}

function assocColor(a: string): string {
    if (["OWNER", "MEMBER", "COLLABORATOR"].includes(a)) return "primaryContainer";
    if (a === "CONTRIBUTOR") return "secondaryContainer";
    if (a === "FIRST_TIMER" || a === "FIRST_TIME_CONTRIBUTOR") return "tertiaryContainer";
    return "surfaceContainerHigh";
}

function assocTextColor(a: string): string {
    if (["OWNER", "MEMBER", "COLLABORATOR"].includes(a)) return "onPrimaryContainer";
    if (a === "CONTRIBUTOR") return "onSecondaryContainer";
    if (a === "FIRST_TIMER" || a === "FIRST_TIME_CONTRIBUTOR") return "onTertiaryContainer";
    return "onSurfaceVariant";
}

export default function ReviewPanel({
    prNumber,
    pr,
    onRefreshPr,
    onSyncQueue,
    onMerge,
    onClosePr,
    notify,
}: {
    prNumber: number;
    pr: PrDetail | null;
    onRefreshPr: () => void;
    onSyncQueue?: (patch: Partial<QueuePr>) => void;
    onMerge: (pr: PrDetail) => void;
    onClosePr: (pr: PrDetail, selectedLabels: string[], comment: string) => void;
    notify: Notify;
}) {
    const [files, setFiles] = useState<PrFile[] | null>(null);
    const [comments, setComments] = useState<PrComment[] | null>(null);
    const [events, setEvents] = useState<PrEvent[] | null>(null);
    const [checks, setChecks] = useState<ChecksPayload | null>(null);
    const [labelsOpen, setLabelsOpen] = useState(false);
    const [showRaw, setShowRaw] = useState(false);
    const [showReqs, setShowReqs] = useState(false);
    const initializedPr = useRef<number | null>(null);
    const refreshRef = useRef(onRefreshPr);
    refreshRef.current = onRefreshPr;
    const syncQueueRef = useRef(onSyncQueue);
    syncQueueRef.current = onSyncQueue;

    const loadFiles = useCallback(() => {
        api<PrFile[]>(`/api/pr/${prNumber}/files`).then(setFiles).catch(() => setFiles([]));
    }, [prNumber]);

    const loadComments = useCallback(() => {
        api<PrComment[]>(`/api/pr/${prNumber}/comments`)
            .then((list) => {
                setComments(list);
                syncQueueRef.current?.({ commentsCount: list.length });
            })
            .catch(() => setComments([]));
    }, [prNumber]);

    const loadEvents = useCallback(() => {
        api<PrEvent[]>(`/api/pr/${prNumber}/events`).then(setEvents).catch(() => setEvents([]));
    }, [prNumber]);

    const loadChecks = useCallback(() => {
        api<ChecksPayload>(`/api/pr/${prNumber}/checks`)
            .then((payload) => {
                setChecks(payload);
                const awaitingWorkflowRunIds = payload.workflowRuns
                    .filter(
                        (r) =>
                            r.status === "waiting" ||
                            r.status === "action_required" ||
                            r.conclusion === "action_required",
                    )
                    .map((r) => r.id);
                syncQueueRef.current?.({
                    checks: summarizeChecks(payload),
                    awaitingWorkflowRunIds,
                });
            })
            .catch(() => {});
    }, [prNumber]);

    useEffect(() => {
        setFiles(null);
        setComments(null);
        setEvents(null);
        setChecks(null);
        initializedPr.current = null;
        setShowRaw(false);
        setShowReqs(false);
        loadFiles();
        loadComments();
        loadEvents();
        loadChecks();
    }, [prNumber, loadFiles, loadComments, loadEvents, loadChecks]);

    useEffect(() => {
        if (!pr || pr.number !== prNumber || initializedPr.current === prNumber) return;
        const p = parsePrBody(pr.body);
        const bypass = pr.labels.some((l) => /bypass/i.test(l.name));
        const reqsComplete =
            p.requirements.length > 0 && p.requirements.every((r) => r.checked);
        setShowRaw(!p.previewUrl || !p.purpose);
        setShowReqs(!(reqsComplete || bypass));
        initializedPr.current = prNumber;
    }, [pr, prNumber]);

    useEffect(() => {
        if (!checks) return;
        const active =
            checks.checkRuns.some((c) => c.status !== "completed") ||
            checks.workflowRuns.some(
                (r) =>
                    r.status !== "completed" ||
                    r.conclusion === "action_required",
            );
        if (!active) return;
        const id = setInterval(loadChecks, 8_000);
        return () => clearInterval(id);
    }, [checks, loadChecks]);

    useEffect(() => {
        if (!checks) return;
        if (checks.checkRuns.some((c) => c.status !== "completed")) return;
        if (
            checks.workflowRuns.some(
                (r) =>
                    (r.status !== "completed" &&
                        r.status !== "waiting" &&
                        r.status !== "action_required") ||
                    r.conclusion === "action_required",
            )
        )
            return;
        refreshRef.current();
    }, [checks]);

    useEffect(() => {
        if (!pr || pr.mergeable !== null) return;
        const id = setTimeout(() => refreshRef.current(), 2000);
        return () => clearTimeout(id);
    }, [pr]);

    const onLabelsSaved = (labels: PrLabel[]) => {
        syncQueueRef.current?.({ labels });
        onRefreshPr();
        loadEvents();
    };

    const parsed = pr ? parsePrBody(pr.body) : null;
    const checkedCount = parsed ? parsed.requirements.filter((r) => r.checked).length : 0;
    const allChecked =
        !!parsed && parsed.requirements.length > 0 && checkedCount === parsed.requirements.length;

    const hasBypass = !!pr?.labels.some((l) => /bypass/i.test(l.name));
    const templateOk = allChecked || hasBypass;

    const previewOk = !!parsed?.previewUrl;
    const jsonReq = parsed?.requirements.find((r) => /json/i.test(r.label));
    const jsonOk = jsonReq ? jsonReq.checked : null;

    const ciNeedsApproval = !!checks?.workflowRuns.some(
        (r) =>
            r.status === "waiting" ||
            r.status === "action_required" ||
            r.conclusion === "action_required",
    );
    const ciFailing = !!checks?.checkRuns.some(
        (c) => c.status === "completed" && c.conclusion && !["success", "neutral", "skipped"].includes(c.conclusion),
    );
    const ciPending =
        !!checks?.checkRuns.some((c) => c.status !== "completed") ||
        !!checks?.workflowRuns.some(
            (r) => r.status !== "completed" && r.status !== "waiting" && r.status !== "action_required",
        );
    const ciOk = checks
        ? !ciFailing && !ciPending && !ciNeedsApproval && checks.checkRuns.length > 0
        : null;

    const ownerCheck = pr ? checkPrOwner(pr.author, files, pr.labels) : null;

    const cardSx = {
        bgcolor: "surfaceContainerLow",
        borderRadius: "16px",
        border: "1px solid",
        borderColor: "outlineVariant",
        p: 2,
    };

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={prNumber}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ type: "spring", stiffness: 300, damping: 32 }}
                style={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}
            >
                {!pr ? (
                    <Stack spacing={1.5} sx={{ p: 0.5 }}>
                        <Skeleton variant="rounded" height={120} sx={{ borderRadius: "16px" }} />
                        <Skeleton variant="rounded" height={320} sx={{ borderRadius: "16px" }} />
                    </Stack>
                ) : (
                    <>
                        <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", pr: 0.5 }}>
                            <Stack spacing={1.5} sx={{ pb: 2 }}>
                                {/* Header card */}
                                <Card sx={cardSx}>
                                    <Stack direction="row" spacing={1.75} sx={{ alignItems: "center", mb: 1.25 }}>
                                        <Avatar
                                            src={pr.avatarUrl}
                                            sx={{
                                                width: 44,
                                                height: 44,
                                                border: "1px solid",
                                                borderColor: "outlineVariant",
                                            }}
                                        />
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Stack direction="row" spacing={1} sx={{ alignItems: "center", mb: 0.25 }}>
                                                <Typography variant="h6" noWrap title={pr.author}>
                                                    {pr.author}
                                                </Typography>
                                                {pr.authorAssociation && (
                                                    <Chip
                                                        size="small"
                                                        label={pr.authorAssociation.replace(/_/g, " ").toLowerCase()}
                                                        sx={{
                                                            height: 20,
                                                            fontSize: 11,
                                                            fontWeight: 700,
                                                            textTransform: "capitalize",
                                                            bgcolor: assocColor(pr.authorAssociation),
                                                            color: assocTextColor(pr.authorAssociation),
                                                        }}
                                                    />
                                                )}
                                            </Stack>
                                            <Typography
                                                variant="body2"
                                                sx={{ color: "text.secondary", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                                                title={pr.title}
                                            >
                                                {pr.title}
                                            </Typography>
                                        </Box>
                                        <Button
                                            variant="contained"
                                            size="small"
                                            href={pr.htmlUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            startIcon={<OpenInNewRounded />}
                                            sx={{ borderRadius: "999px", flexShrink: 0 }}
                                        >
                                            Open on GitHub
                                        </Button>
                                    </Stack>

                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        useFlexGap
                                        sx={{ flexWrap: "wrap", alignItems: "center", mb: 1.5, fontVariantNumeric: "tabular-nums" }}
                                    >
                                        <Typography variant="caption" sx={{ fontWeight: 700, color: "primary.main" }}>
                                            #{pr.number}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                            · opened {timeAgo(pr.createdAt)}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                            · {pr.changedFiles} file{pr.changedFiles === 1 ? "" : "s"} changed
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "success.main", fontWeight: 700 }}>
                                            +{pr.additions}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: "error.main", fontWeight: 700 }}>
                                            −{pr.deletions}
                                        </Typography>
                                    </Stack>

                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        useFlexGap
                                        sx={{ flexWrap: "wrap" }}
                                    >
                                        <StatusPill label="Template check" ok={templateOk} />
                                        <StatusPill label="Website preview" ok={previewOk} />
                                        {jsonReq && <StatusPill label="JSON valid" ok={jsonOk} />}
                                        <StatusPill
                                            label={
                                                ownerCheck?.bypassed
                                                    ? "Owner check (bypassed)"
                                                    : "Owner check"
                                            }
                                            ok={ownerCheck?.ok ?? null}
                                        />
                                        <StatusPill
                                            label={ciNeedsApproval ? "CI (needs approval)" : "CI"}
                                            ok={ciOk}
                                        />
                                    </Stack>

                                    <Divider sx={{ my: 1.5 }} />

                                    <Stack
                                        direction="row"
                                        spacing={0.75}
                                        useFlexGap
                                        sx={{ flexWrap: "wrap", alignItems: "center" }}
                                    >
                                        {pr.labels.length === 0 ? (
                                            <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                                No labels
                                            </Typography>
                                        ) : (
                                            pr.labels.map((l) => (
                                                <LabelChip key={l.name} label={l} onClick={() => setLabelsOpen(true)} />
                                            ))
                                        )}
                                        <Button
                                            variant="text"
                                            size="small"
                                            startIcon={<LocalOfferRounded sx={{ fontSize: 14 }} />}
                                            onClick={() => setLabelsOpen(true)}
                                            sx={{ ml: "auto", minHeight: 26, px: 1, fontSize: 12, color: "text.secondary" }}
                                        >
                                            {pr.labels.length ? "Edit labels" : "Add labels"}
                                        </Button>
                                    </Stack>

                                    {ownerCheck && ownerCheck.mismatches.length > 0 && (
                                        <Alert
                                            severity={ownerCheck.bypassed ? "info" : "warning"}
                                            sx={{ mt: 2 }}
                                        >
                                            <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                                                {ownerCheck.bypassed
                                                    ? "Owner check bypassed (ci bypass owner check)"
                                                    : "Subdomain owner mismatch"}
                                            </Typography>
                                            <Stack spacing={0.25} sx={{ mt: 0.5 }}>
                                                {ownerCheck.mismatches.map((m) => (
                                                    <Typography key={m.filename} variant="body2">
                                                        {m.reason}
                                                    </Typography>
                                                ))}
                                            </Stack>
                                        </Alert>
                                    )}
                                </Card>

                                {/* Website + purpose + requirements + description card */}
                                <Card sx={cardSx}>
                                    <Stack spacing={1.5}>
                                        <Box>
                                            <Typography variant="subtitle2" sx={{ color: "text.secondary", fontWeight: 700, mb: 0.5 }}>
                                                Website purpose
                                            </Typography>
                                            {parsed?.purpose ? (
                                                <Markdown>{parsed.purpose}</Markdown>
                                            ) : (
                                                <Typography variant="body2" sx={{ color: "error.main" }}>
                                                    No purpose provided.
                                                </Typography>
                                            )}
                                        </Box>
                                        <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                                            <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, flexShrink: 0 }}>
                                                Preview:
                                            </Typography>
                                            {parsed?.previewUrl ? (
                                                <Link
                                                    href={parsed.previewUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    underline="hover"
                                                    variant="body2"
                                                    noWrap
                                                    sx={{ overflow: "hidden", textOverflow: "ellipsis" }}
                                                >
                                                    {parsed.previewUrl}
                                                </Link>
                                            ) : (
                                                <Typography variant="body2" sx={{ color: "error.main" }}>
                                                    No preview link found.
                                                </Typography>
                                            )}
                                        </Stack>
                                        <Divider />
                                        <Box>
                                            <Stack
                                                direction="row"
                                                spacing={1}
                                                onClick={() => setShowReqs((s) => !s)}
                                                sx={{ alignItems: "center", cursor: "pointer", userSelect: "none", py: 0.25, color: "text.secondary", "&:hover": { color: "text.primary" } }}
                                            >
                                                <Typography variant="subtitle2" sx={{ flex: 1, fontWeight: 700, color: "inherit" }}>
                                                    Requirements
                                                </Typography>
                                                {hasBypass && (
                                                    <Chip
                                                        size="small"
                                                        label="Bypassed"
                                                        sx={{
                                                            bgcolor: "tertiaryContainer",
                                                            color: "onTertiaryContainer",
                                                            fontWeight: 700,
                                                            height: 22,
                                                        }}
                                                    />
                                                )}
                                                {parsed && parsed.requirements.length > 0 && (
                                                    <Chip
                                                        size="small"
                                                        label={`${checkedCount}/${parsed.requirements.length}`}
                                                        sx={{
                                                            fontWeight: 700,
                                                            height: 22,
                                                            bgcolor: allChecked || hasBypass ? "successContainer" : "errorContainer",
                                                            color: allChecked || hasBypass ? "onSuccessContainer" : "onErrorContainer",
                                                        }}
                                                    />
                                                )}
                                                <ExpandMoreRounded fontSize="small" sx={{ transform: showReqs ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                                            </Stack>
                                            <Collapse in={showReqs}>
                                                <Box sx={{ pt: 1 }}>
                                                    {parsed && parsed.requirements.length === 0 ? (
                                                        <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                                            No requirement checkboxes found.
                                                        </Typography>
                                                    ) : (
                                                        <Stack spacing={0.25}>
                                                            {parsed?.requirements.map((r, i) => (
                                                                <Stack
                                                                    key={i}
                                                                    direction="row"
                                                                    spacing={1}
                                                                    sx={{
                                                                        alignItems: "center",
                                                                        px: 1,
                                                                        py: 0.5,
                                                                        borderRadius: "10px",
                                                                        bgcolor: r.checked ? "transparent" : "errorContainer",
                                                                    }}
                                                                >
                                                                    {r.checked ? (
                                                                        <CheckCircleRounded sx={{ fontSize: 17, color: "success.main" }} />
                                                                    ) : (
                                                                        <CancelRounded sx={{ fontSize: 17, color: "onErrorContainer" }} />
                                                                    )}
                                                                    <Typography variant="body2">{r.label}</Typography>
                                                                </Stack>
                                                            ))}
                                                        </Stack>
                                                    )}
                                                </Box>
                                            </Collapse>
                                        </Box>
                                        <Divider />
                                        <Box>
                                            <Stack
                                                direction="row"
                                                onClick={() => setShowRaw((s) => !s)}
                                                sx={{ alignItems: "center", cursor: "pointer", userSelect: "none", py: 0.25, color: "text.secondary", "&:hover": { color: "text.primary" } }}
                                            >
                                                <Typography variant="subtitle2" sx={{ flex: 1, fontWeight: 700, color: "inherit" }}>
                                                    Full description
                                                </Typography>
                                                <ExpandMoreRounded fontSize="small" sx={{ transform: showRaw ? "rotate(180deg)" : "none", transition: "transform 200ms" }} />
                                            </Stack>
                                            <Collapse in={showRaw}>
                                                <Box sx={{ pt: 1 }}>
                                                    <Markdown>{pr.body || "_No description._"}</Markdown>
                                                </Box>
                                            </Collapse>
                                        </Box>
                                    </Stack>
                                </Card>

                                {/* Files */}
                                <Box>
                                    <Typography
                                        variant="overline"
                                        sx={{ display: "block", color: "text.secondary", fontWeight: 700, letterSpacing: 0.8, mb: 0.75, px: 0.5 }}
                                    >
                                        Files changed
                                    </Typography>
                                    <FilesTab files={files} />
                                </Box>

                                {/* Checks */}
                                <ChecksTab
                                    prNumber={prNumber}
                                    checks={checks}
                                    onRefresh={() => {
                                        loadChecks();
                                        onRefreshPr();
                                    }}
                                />

                                {/* Comments */}
                                <Box>
                                    <Typography
                                        variant="overline"
                                        sx={{ display: "block", color: "text.secondary", fontWeight: 700, letterSpacing: 0.8, mb: 0.75, px: 0.5 }}
                                    >
                                        Comments
                                    </Typography>
                                    <CommentsTab
                                        prNumber={prNumber}
                                        comments={comments}
                                        events={events}
                                        onRefresh={() => {
                                            loadComments();
                                            loadEvents();
                                            onRefreshPr();
                                        }}
                                    />
                                </Box>
                            </Stack>

                            <Box sx={{ position: "sticky", bottom: 8, zIndex: 10, pt: 1 }}>
                                <ActionBar
                                    pr={pr}
                                    checks={checks}
                                    onMerged={() => onMerge(pr)}
                                    onClosed={(selectedLabels, comment) =>
                                        onClosePr(pr, selectedLabels, comment)
                                    }
                                    onRefreshPr={onRefreshPr}
                                    onRefreshChecks={loadChecks}
                                    notify={notify}
                                />
                            </Box>
                        </Box>

                        <LabelsDialog
                            open={labelsOpen}
                            onClose={() => setLabelsOpen(false)}
                            prNumber={prNumber}
                            current={pr.labels}
                            onSaved={onLabelsSaved}
                        />
                    </>
                )}
            </motion.div>
        </AnimatePresence>
    );
}
