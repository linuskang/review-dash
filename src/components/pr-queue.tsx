"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    IconButton,
    List,
    ListItemButton,
    Skeleton,
    Stack,
    Tooltip,
    Typography,
} from "@mui/material";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import ChatBubbleOutlineRounded from "@mui/icons-material/ChatBubbleOutlineRounded";
import PlayCircleFilledWhiteRounded from "@mui/icons-material/PlayCircleFilledWhiteRounded";
import LabelChip from "./label-chip";
import { timeAgo } from "@/lib/client";
import type { QueuePr } from "@/lib/types";

const MAX_CHIPS = 3;

export default function PrQueue({
    prs,
    selected,
    onSelect,
    loading,
    hasMore,
    loadingMore,
    approvingAllCi,
    onLoadMore,
    onRefresh,
    onApproveAllCi,
}: {
    prs: QueuePr[];
    selected: number | null;
    onSelect: (n: number) => void;
    loading: boolean;
    hasMore: boolean;
    loadingMore: boolean;
    approvingAllCi?: boolean;
    onLoadMore: () => void;
    onRefresh: () => void;
    onApproveAllCi?: () => void;
}) {
    const prsNeedingApproval = prs.filter(
        (p) => (p.awaitingWorkflowRunIds?.length ?? 0) > 0,
    );

    return (
        <Box
            component="nav"
            sx={{
                flex: { xs: "0 0 auto", md: "1 1 0" },
                width: { xs: "100%", md: "auto" },
                minWidth: { xs: 0, md: 280 },
                height: { xs: "auto", md: "100%" },
                maxHeight: { xs: 180, md: "none" },
                flexShrink: 0,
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
                spacing={1}
                sx={{
                    alignItems: "center",
                    px: 2,
                    py: 1.25,
                    borderBottom: "1px solid",
                    borderColor: "outlineVariant",
                }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                    Review Queue
                </Typography>
                {!loading && (
                    <Chip
                        size="small"
                        label={hasMore ? `${prs.length}+` : prs.length}
                        sx={{
                            height: 20,
                            fontSize: 11,
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                            bgcolor: "surfaceContainerHigh",
                            color: "text.secondary",
                        }}
                    />
                )}
                <Box sx={{ flex: 1 }} />
                <Tooltip title="Refresh queue">
                    <IconButton onClick={onRefresh} size="small">
                        <RefreshRounded fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Stack>

            {!loading && prsNeedingApproval.length > 0 && onApproveAllCi && (
                <Box
                    sx={{
                        px: 1.25,
                        py: 1,
                        borderBottom: "1px solid",
                        borderColor: "outlineVariant",
                        bgcolor: "surfaceContainer",
                    }}
                >
                    <Button
                        size="small"
                        variant="contained"
                        color="warning"
                        fullWidth
                        disabled={approvingAllCi}
                        onClick={onApproveAllCi}
                        startIcon={
                            approvingAllCi ? (
                                <CircularProgress size={14} color="inherit" />
                            ) : (
                                <PlayCircleFilledWhiteRounded />
                            )
                        }
                        sx={{
                            borderRadius: "10px",
                            fontWeight: 700,
                            textTransform: "none",
                        }}
                    >
                        {approvingAllCi
                            ? "Approving workflows…"
                            : `Approve all CI (${prsNeedingApproval.length} PR${prsNeedingApproval.length === 1 ? "" : "s"})`}
                    </Button>
                </Box>
            )}

            <List
                sx={{
                    overflowY: { xs: "hidden", md: "auto" },
                    overflowX: { xs: "auto", md: "hidden" },
                    flex: 1,
                    display: "flex",
                    flexDirection: { xs: "row", md: "column" },
                    gap: { xs: 1, md: 0.5 },
                    p: 1,
                }}
                disablePadding
            >
                {loading &&
                    Array.from({ length: 6 }).map((_, i) => (
                        <Skeleton
                            key={i}
                            variant="rounded"
                            height={74}
                            sx={{ borderRadius: "12px", mb: 0.5 }}
                        />
                    ))}

                {!loading && prs.length === 0 && (
                    <Stack
                        sx={{
                            alignItems: "center",
                            py: 8,
                            px: 2,
                        }}>
                        <Typography variant="subtitle1">Queue is clear</Typography>
                    </Stack>
                )}

                <AnimatePresence initial={false}>
                    {prs.map((pr) => {
                        const active = pr.number === selected;
                        return (
                            <motion.div
                                key={pr.number}
                                layout
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                transition={{ type: "spring", stiffness: 400, damping: 34 }}
                                style={{ width: "100%", minWidth: 260, flexShrink: 0 }}
                            >
                                <ListItemButton
                                    selected={active}
                                    onClick={() => onSelect(pr.number)}
                                    sx={{
                                        alignItems: "flex-start",
                                        borderRadius: "12px",
                                        px: 1.5,
                                        py: 1.15,
                                        border: "1px solid",
                                        borderColor: active ? "primary.main" : "transparent",
                                        "&:hover": {
                                            bgcolor: active ? "primaryContainer" : "surfaceContainer",
                                        },
                                        "&.Mui-selected": {
                                            bgcolor: "primaryContainer",
                                            color: "onPrimaryContainer",
                                            "&:hover": { bgcolor: "primaryContainer" },
                                        },
                                    }}
                                >
                                    <Stack direction="row" spacing={1.25} sx={{ width: "100%", minWidth: 0, alignItems: "stretch" }}>
                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", mb: 0.25 }}>
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 700,
                                                        fontVariantNumeric: "tabular-nums",
                                                        color: active ? "onPrimaryContainer" : "primary.main",
                                                    }}
                                                >
                                                    #{pr.number}{pr.draft ? " · draft" : ""}
                                                </Typography>
                                                {pr.authorAssociation && ["FIRST_TIMER", "FIRST_TIME_CONTRIBUTOR"].includes(pr.authorAssociation) && (
                                                    <Chip
                                                        size="small"
                                                        label="new"
                                                        sx={{ height: 16, fontSize: 10, fontWeight: 700, bgcolor: "tertiaryContainer", color: "onTertiaryContainer" }}
                                                    />
                                                )}
                                            </Stack>
                                            <Typography
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 600,
                                                    lineHeight: 1.3,
                                                    display: "-webkit-box",
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: "vertical",
                                                    overflow: "hidden",
                                                    mb: 0.75,
                                                }}
                                            >
                                                {pr.title}
                                            </Typography>
                                            <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", mb: pr.labels.length > 0 ? 0.75 : 0 }}>
                                                <Avatar src={pr.avatarUrl} sx={{ width: 18, height: 18 }} />
                                                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                                                    {pr.author}
                                                </Typography>
                                                <Typography variant="caption" sx={{ color: active ? "onPrimaryContainer" : "text.secondary", opacity: active ? 0.8 : 1 }}>
                                                    · {timeAgo(pr.createdAt)}
                                                </Typography>
                                            </Stack>
                                            {pr.labels.length > 0 && (
                                                <Stack
                                                    direction="row"
                                                    spacing={0.5}
                                                    useFlexGap
                                                    sx={{ flexWrap: "wrap" }}
                                                >
                                                    {pr.labels.slice(0, MAX_CHIPS).map((l) => (
                                                        <LabelChip key={l.name} label={l} />
                                                    ))}
                                                    {pr.labels.length > MAX_CHIPS && (
                                                        <Typography
                                                            variant="caption"
                                                            sx={{ color: "text.secondary", alignSelf: "center" }}
                                                        >
                                                            +{pr.labels.length - MAX_CHIPS}
                                                        </Typography>
                                                    )}
                                                </Stack>
                                            )}
                                        </Box>
                                        <Stack sx={{ minWidth: 72, alignItems: "flex-end", justifyContent: "space-between" }}>
                                            {pr.checks && pr.checks.total > 0 && (
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        fontWeight: 700,
                                                        fontVariantNumeric: "tabular-nums",
                                                        color:
                                                            pr.checks.failed > 0
                                                                ? "error.main"
                                                                : pr.checks.pending > 0
                                                                  ? "warning.main"
                                                                  : "success.main",
                                                    }}
                                                >
                                                    {pr.checks.passed}/{pr.checks.total} checks
                                                </Typography>
                                            )}
                                            <Box sx={{ flex: 1 }} />
                                            {typeof pr.commentsCount === "number" && pr.commentsCount > 0 && (
                                                <Stack direction="row" spacing={0.25} sx={{ alignItems: "center" }}>
                                                    <ChatBubbleOutlineRounded sx={{ fontSize: 13, color: "text.secondary" }} />
                                                    <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
                                                        {pr.commentsCount}
                                                    </Typography>
                                                </Stack>
                                            )}
                                        </Stack>
                                    </Stack>
                                </ListItemButton>
                            </motion.div>
                        );
                    })}
                </AnimatePresence>

                {!loading && hasMore && (
                    <Box sx={{ p: 0.75, flexShrink: 0, display: "flex", justifyContent: "center" }}>
                        <Button
                            size="small"
                            variant="outlined"
                            fullWidth
                            disabled={loadingMore}
                            onClick={onLoadMore}
                            startIcon={loadingMore ? <CircularProgress size={14} thickness={5} /> : undefined}
                            sx={{
                                borderRadius: "12px",
                                textTransform: "none",
                                fontWeight: 600,
                                borderColor: "outlineVariant",
                                color: "text.secondary",
                                "&:hover": {
                                    borderColor: "primary.main",
                                    bgcolor: "surfaceContainer",
                                },
                            }}
                        >
                            {loadingMore ? "Loading…" : "Load next 100"}
                        </Button>
                    </Box>
                )}
            </List>
        </Box>
    );
}
