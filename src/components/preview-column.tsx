"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
    Box,
    Button,
    Card,
    Chip,
    CircularProgress,
    IconButton,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import VisibilityOffRounded from "@mui/icons-material/VisibilityOffRounded";
import VisibilityRounded from "@mui/icons-material/VisibilityRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import PhotoCameraRounded from "@mui/icons-material/PhotoCameraRounded";
import LanguageRounded from "@mui/icons-material/LanguageRounded";
import { api } from "@/lib/client";
import { parsePrBody } from "@/lib/parse";
import type { PrDetail } from "@/lib/types";

const STORAGE_KEY = "isd_preview_open";
const MODE_STORAGE_KEY = "isd_preview_mode";

type PreviewMode = "live" | "screenshot";

interface ProbeResult {
    ok: boolean;
    status: number | null;
    finalUrl: string;
    frameBlocked: boolean;
    reason: string | null;
    hasCfScreenshot: boolean;
}

export default function PreviewColumn({ pr }: { pr: PrDetail | null }) {
    const [open, setOpen] = useState(true);
    const [showPreview, setShowPreview] = useState(true);
    const [previewKey, setPreviewKey] = useState(0);
    const [forceRefreshShot, setForceRefreshShot] = useState(false);
    const [probe, setProbe] = useState<ProbeResult | null>(null);
    const [probing, setProbing] = useState(false);
    const [mode, setMode] = useState<PreviewMode>("live");
    const preferredModeRef = useRef<PreviewMode>("live");
    const [shotLoading, setShotLoading] = useState(false);
    const [shotError, setShotError] = useState(false);

    useEffect(() => {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === "0") setOpen(false);
        const storedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
        if (storedMode === "screenshot") {
            preferredModeRef.current = "screenshot";
            setMode("screenshot");
        }
    }, []);

    const toggleOpen = () => {
        setOpen((o) => {
            const next = !o;
            window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
            return next;
        });
    };

    const parsedUrl = pr ? parsePrBody(pr.body).previewUrl : null;
    // `allow-scripts allow-same-origin` is only safe for cross-origin pages, so never frame our own origin.
    const previewUrl =
        parsedUrl && typeof window !== "undefined" && new URL(parsedUrl).origin === window.location.origin
            ? null
            : parsedUrl;

    // Probe headers on URL change to detect X-Frame-Options / CSP frame-ancestors and HTTP status.
    // When the user's preferred mode is "screenshot", start loading the screenshot immediately
    // without waiting for the probe.
    useEffect(() => {
        const saved =
            typeof window !== "undefined" && window.localStorage.getItem(MODE_STORAGE_KEY) === "screenshot"
                ? "screenshot"
                : preferredModeRef.current;
        preferredModeRef.current = saved;

        if (!previewUrl) {
            setProbe(null);
            setProbing(false);
            setMode(saved);
            setShotLoading(false);
            setShotError(false);
            return;
        }
        let cancelled = false;
        const startInShot = saved === "screenshot";
        setProbing(!startInShot);
        setProbe(null);
        setForceRefreshShot(false);
        setShotError(false);
        setMode(saved);
        setShotLoading(startInShot);

        api<ProbeResult>(`/api/preview/check?url=${encodeURIComponent(previewUrl)}`)
            .then((res) => {
                if (cancelled) return;
                setProbe(res);
                if (!startInShot && res.frameBlocked) {
                    setMode("screenshot");
                    setShotLoading(true);
                }
            })
            .catch(() => {
                if (cancelled) return;
                setProbe(null);
            })
            .finally(() => {
                if (!cancelled) setProbing(false);
            });

        return () => {
            cancelled = true;
        };
    }, [previewUrl]);

    const handleModeChange = (next: PreviewMode) => {
        preferredModeRef.current = next;
        window.localStorage.setItem(MODE_STORAGE_KEY, next);
        if (next === mode) return;
        setMode(next);
        setProbing(false);
        if (next === "screenshot") {
            setShotError(false);
            setShotLoading(true);
        }
    };

    const handleReload = () => {
        if (mode === "screenshot") {
            setForceRefreshShot(true);
            setShotError(false);
            setShotLoading(true);
        }
        setPreviewKey((k) => k + 1);
    };

    const screenshotSrc = previewUrl
        ? `/api/preview/screenshot?url=${encodeURIComponent(previewUrl)}${forceRefreshShot ? "&refresh=1" : ""}&k=${previewKey}`
        : null;

    if (!open) {
        return (
            <Box
                sx={{
                    width: 44,
                    flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: "surfaceContainerLow",
                    borderRadius: "16px",
                    border: "1px solid",
                    borderColor: "outlineVariant",
                }}
            >
                <Tooltip title="Show website preview" placement="left">
                    <IconButton onClick={toggleOpen} size="small">
                        <ChevronLeftRounded />
                    </IconButton>
                </Tooltip>
            </Box>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            style={{ flex: "2.5 1 0", minWidth: 360, flexShrink: 0, display: "flex", flexDirection: "column" }}
        >
            <Card
                sx={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    bgcolor: "surfaceContainerLow",
                    borderRadius: "16px",
                    border: "1px solid",
                    borderColor: "outlineVariant",
                    overflow: "hidden",
                }}
            >
                <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{
                        alignItems: "center",
                        px: 2,
                        py: 1,
                        borderBottom: "1px solid",
                        borderColor: "outlineVariant",
                    }}
                >
                    <Typography variant="subtitle2" sx={{ flex: 1, minWidth: 0 }} noWrap>
                        Website preview
                    </Typography>
                    {previewUrl && (
                        <>
                            <Stack
                                direction="row"
                                spacing={0.25}
                                sx={{
                                    bgcolor: "surfaceContainer",
                                    borderRadius: "999px",
                                    p: 0.25,
                                    border: "1px solid",
                                    borderColor: "outlineVariant",
                                    mr: 0.5,
                                }}
                            >
                                <Tooltip title="Live interactive iframe">
                                    <Button
                                        size="small"
                                        startIcon={<LanguageRounded sx={{ fontSize: 14 }} />}
                                        onClick={() => handleModeChange("live")}
                                        sx={{
                                            minHeight: 24,
                                            px: 1,
                                            py: 0,
                                            fontSize: 11.5,
                                            fontWeight: 600,
                                            borderRadius: "999px",
                                            textTransform: "none",
                                            bgcolor: mode === "live" ? "primaryContainer" : "transparent",
                                            color: mode === "live" ? "onPrimaryContainer" : "text.secondary",
                                            "&:hover": {
                                                bgcolor: mode === "live" ? "primaryContainer" : "surfaceContainerHigh",
                                            },
                                        }}
                                    >
                                        Live
                                    </Button>
                                </Tooltip>
                                <Tooltip title="Rendered full-page screenshot (bypasses iframe blocks)">
                                    <Button
                                        size="small"
                                        startIcon={<PhotoCameraRounded sx={{ fontSize: 14 }} />}
                                        onClick={() => handleModeChange("screenshot")}
                                        sx={{
                                            minHeight: 24,
                                            px: 1,
                                            py: 0,
                                            fontSize: 11.5,
                                            fontWeight: 600,
                                            borderRadius: "999px",
                                            textTransform: "none",
                                            bgcolor: mode === "screenshot" ? "primaryContainer" : "transparent",
                                            color: mode === "screenshot" ? "onPrimaryContainer" : "text.secondary",
                                            "&:hover": {
                                                bgcolor: mode === "screenshot" ? "primaryContainer" : "surfaceContainerHigh",
                                            },
                                        }}
                                    >
                                        Shot
                                    </Button>
                                </Tooltip>
                            </Stack>
                            <Tooltip title={showPreview ? "Hide" : "Show"}>
                                <IconButton size="small" onClick={() => setShowPreview((s) => !s)}>
                                    {showPreview ? (
                                        <VisibilityOffRounded fontSize="small" />
                                    ) : (
                                        <VisibilityRounded fontSize="small" />
                                    )}
                                </IconButton>
                            </Tooltip>
                            <Tooltip title={mode === "screenshot" ? "Retake screenshot" : "Reload"}>
                                <IconButton size="small" onClick={handleReload}>
                                    <RefreshRounded fontSize="small" />
                                </IconButton>
                            </Tooltip>
                            <Tooltip title="Open site">
                                <IconButton size="small" href={previewUrl} target="_blank" rel="noreferrer">
                                    <OpenInNewRounded fontSize="small" />
                                </IconButton>
                            </Tooltip>
                        </>
                    )}
                    <Tooltip title="Hide preview column">
                        <IconButton size="small" onClick={toggleOpen}>
                            <ChevronRightRounded fontSize="small" />
                        </IconButton>
                    </Tooltip>
                </Stack>

                {previewUrl && showPreview && probe && (probe.frameBlocked || !probe.ok) && (
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            alignItems: "center",
                            px: 1.5,
                            py: 0.625,
                            borderBottom: "1px solid",
                            borderColor: "outlineVariant",
                            bgcolor: !probe.ok ? "errorContainer" : "surfaceContainer",
                            color: !probe.ok ? "onErrorContainer" : "text.secondary",
                        }}
                    >
                        {probe.status && !probe.ok && (
                            <Chip
                                size="small"
                                label={`HTTP ${probe.status}`}
                                sx={{
                                    height: 18,
                                    fontSize: 10.5,
                                    fontWeight: 700,
                                    bgcolor: "error.main",
                                    color: "error.contrastText",
                                }}
                            />
                        )}
                        <Typography variant="caption" noWrap sx={{ flex: 1, fontWeight: 550 }}>
                            {!probe.ok
                                ? probe.reason || `Site returned HTTP ${probe.status}`
                                : mode === "screenshot"
                                  ? `Showing screenshot — site blocks iframes (${probe.reason})`
                                  : `Site blocks iframes (${probe.reason})`}
                        </Typography>
                    </Stack>
                )}

                <Box sx={{ flex: 1, minHeight: 0, p: 1.5, display: "flex", flexDirection: "column" }}>
                    {!pr ? (
                        <Box sx={{ flex: 1, borderRadius: "16px", bgcolor: "surfaceContainer" }} />
                    ) : !previewUrl ? (
                        <Stack
                            sx={{
                                flex: 1,
                                alignItems: "center",
                                justifyContent: "center",
                                textAlign: "center",
                                px: 2,
                            }}
                        >
                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                No preview link in the PR description.
                            </Typography>
                        </Stack>
                    ) : !showPreview ? (
                        <Stack
                            sx={{
                                flex: 1,
                                alignItems: "center",
                                justifyContent: "center",
                            }}
                        >
                            <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                Preview hidden.
                            </Typography>
                        </Stack>
                    ) : probing ? (
                        <Stack
                            spacing={1.25}
                            sx={{
                                flex: 1,
                                alignItems: "center",
                                justifyContent: "center",
                                borderRadius: "16px",
                                bgcolor: "surfaceContainer",
                                border: "1px solid",
                                borderColor: "outlineVariant",
                            }}
                        >
                            <CircularProgress size={22} />
                            <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                Checking preview…
                            </Typography>
                        </Stack>
                    ) : mode === "screenshot" && screenshotSrc ? (
                        <Box
                            sx={{
                                flex: 1,
                                minHeight: 0,
                                borderRadius: "16px",
                                overflow: "hidden",
                                border: "1px solid",
                                borderColor: "outlineVariant",
                                bgcolor: "surfaceContainer",
                                position: "relative",
                                display: "flex",
                                flexDirection: "column",
                            }}
                        >
                            {shotLoading && !shotError && (
                                <Stack
                                    spacing={1.25}
                                    sx={{
                                        position: "absolute",
                                        inset: 0,
                                        alignItems: "center",
                                        justifyContent: "center",
                                        bgcolor: "surfaceContainer",
                                        zIndex: 1,
                                    }}
                                >
                                    <CircularProgress size={24} />
                                    <Typography variant="caption" sx={{ color: "text.secondary" }}>
                                        Rendering screenshot…
                                    </Typography>
                                </Stack>
                            )}
                            {shotError ? (
                                <Stack
                                    spacing={1.5}
                                    sx={{
                                        flex: 1,
                                        alignItems: "center",
                                        justifyContent: "center",
                                        textAlign: "center",
                                        p: 3,
                                    }}
                                >
                                    <Typography variant="body2" sx={{ color: "text.secondary" }}>
                                        Could not render a screenshot for this site.
                                    </Typography>
                                    <Stack direction="row" spacing={1}>
                                        <Button size="small" variant="outlined" onClick={handleReload}>
                                            Retry
                                        </Button>
                                        <Button
                                            size="small"
                                            variant="contained"
                                            href={previewUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            endIcon={<OpenInNewRounded />}
                                        >
                                            Open site
                                        </Button>
                                    </Stack>
                                </Stack>
                            ) : (
                                <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", bgcolor: "#fff" }}>
                                    <Box
                                        key={`${previewUrl}:${previewKey}:${forceRefreshShot ? "1" : "0"}`}
                                        component="img"
                                        src={screenshotSrc}
                                        alt={`Screenshot of ${previewUrl}`}
                                        onLoad={() => setShotLoading(false)}
                                        onError={() => {
                                            setShotLoading(false);
                                            setShotError(true);
                                        }}
                                        sx={{
                                            width: "100%",
                                            height: "auto",
                                            display: "block",
                                        }}
                                    />
                                </Box>
                            )}
                        </Box>
                    ) : (
                        <Box
                            sx={{
                                flex: 1,
                                minHeight: 0,
                                borderRadius: "16px",
                                overflow: "hidden",
                                border: "1px solid",
                                borderColor: "outlineVariant",
                            }}
                        >
                            <Box
                                key={previewKey}
                                component="iframe"
                                src={previewUrl}
                                title="Website preview"
                                sandbox="allow-scripts allow-same-origin"
                                referrerPolicy="no-referrer"
                                sx={{ width: "100%", height: "100%", border: 0, display: "block", bgcolor: "#fff" }}
                            />
                        </Box>
                    )}
                </Box>
            </Card>
        </motion.div>
    );
}
