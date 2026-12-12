"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import CssBaseline from "@mui/material/CssBaseline";
import {
    createTheme,
    ThemeProvider,
    type PaletteMode,
    type Theme,
} from "@mui/material/styles";
import type {} from "@mui/material/themeCssVarsAugmentation";

// ---------------------------------------------------------------------------
// Material Design 3 — Crisp developer-focused slate & indigo color schemes.
// ---------------------------------------------------------------------------

declare module "@mui/material/styles" {
    interface Palette {
        primaryContainer: string;
        onPrimaryContainer: string;
        secondaryContainer: string;
        onSecondaryContainer: string;
        tertiaryContainer: string;
        onTertiaryContainer: string;
        errorContainer: string;
        onErrorContainer: string;
        successContainer: string;
        onSuccessContainer: string;
        surfaceContainerLowest: string;
        surfaceContainerLow: string;
        surfaceContainer: string;
        surfaceContainerHigh: string;
        surfaceContainerHighest: string;
        onSurfaceVariant: string;
        outline: string;
        outlineVariant: string;
    }
    interface PaletteOptions {
        primaryContainer?: string;
        onPrimaryContainer?: string;
        secondaryContainer?: string;
        onSecondaryContainer?: string;
        tertiaryContainer?: string;
        onTertiaryContainer?: string;
        errorContainer?: string;
        onErrorContainer?: string;
        successContainer?: string;
        onSuccessContainer?: string;
        surfaceContainerLowest?: string;
        surfaceContainerLow?: string;
        surfaceContainer?: string;
        surfaceContainerHigh?: string;
        surfaceContainerHighest?: string;
        onSurfaceVariant?: string;
        outline?: string;
        outlineVariant?: string;
    }
}

declare module "@mui/material/Button" {
    interface ButtonPropsVariantOverrides {
        tonal: true;
    }
}

const md3 = {
    light: {
        primary: "#4F46E5",
        onPrimary: "#FFFFFF",
        primaryContainer: "#E0E7FF",
        onPrimaryContainer: "#1E1B4B",
        secondary: "#475569",
        onSecondary: "#FFFFFF",
        secondaryContainer: "#E2E8F0",
        onSecondaryContainer: "#0F172A",
        tertiary: "#0284C7",
        tertiaryContainer: "#E0F2FE",
        onTertiaryContainer: "#0C4A6E",
        error: "#DC2626",
        onError: "#FFFFFF",
        errorContainer: "#FEE2E2",
        onErrorContainer: "#7F1D1D",
        success: "#16A34A",
        successContainer: "#DCFCE7",
        onSuccessContainer: "#14532D",
        surface: "#F6F8FC",
        onSurface: "#0F172A",
        onSurfaceVariant: "#475569",
        surfaceContainerLowest: "#FFFFFF",
        surfaceContainerLow: "#FFFFFF",
        surfaceContainer: "#F1F5F9",
        surfaceContainerHigh: "#E8EEF5",
        surfaceContainerHighest: "#DCE4EF",
        outline: "#94A3B8",
        outlineVariant: "#E2E8F0",
    },
    dark: {
        primary: "#818CF8",
        onPrimary: "#1E1B4B",
        primaryContainer: "#2E2A69",
        onPrimaryContainer: "#E0E7FF",
        secondary: "#94A3B8",
        onSecondary: "#0F172A",
        secondaryContainer: "#1E293B",
        onSecondaryContainer: "#E2E8F0",
        tertiary: "#38BDF8",
        tertiaryContainer: "#123347",
        onTertiaryContainer: "#BAE6FD",
        error: "#F87171",
        onError: "#450A0A",
        errorContainer: "#3E1A1E",
        onErrorContainer: "#FECACA",
        success: "#4ADE80",
        successContainer: "#123524",
        onSuccessContainer: "#BBF7D0",
        surface: "#0B0E14",
        onSurface: "#E2E8F0",
        onSurfaceVariant: "#94A3B8",
        surfaceContainerLowest: "#07090E",
        surfaceContainerLow: "#111620",
        surfaceContainer: "#161C28",
        surfaceContainerHigh: "#1D2433",
        surfaceContainerHighest: "#262F42",
        outline: "#64748B",
        outlineVariant: "#242D3D",
    },
} as const;

const EMPHASIZED = "cubic-bezier(0.2, 0, 0, 1)";
const EMPHASIZED_ACCEL = "cubic-bezier(0.3, 0, 0.8, 0.15)";

function buildTheme(mode: PaletteMode): Theme {
    const c = md3[mode];
    return createTheme({
        palette: {
            mode,
            primary: { main: c.primary, contrastText: c.onPrimary },
            secondary: { main: c.secondary, contrastText: c.onSecondary },
            error: { main: c.error, contrastText: c.onError },
            success: { main: c.success },
            background: { default: c.surface, paper: c.surfaceContainerLow },
            text: { primary: c.onSurface, secondary: c.onSurfaceVariant },
            divider: c.outlineVariant,
            primaryContainer: c.primaryContainer,
            onPrimaryContainer: c.onPrimaryContainer,
            secondaryContainer: c.secondaryContainer,
            onSecondaryContainer: c.onSecondaryContainer,
            tertiaryContainer: c.tertiaryContainer,
            onTertiaryContainer: c.onTertiaryContainer,
            errorContainer: c.errorContainer,
            onErrorContainer: c.onErrorContainer,
            successContainer: c.successContainer,
            onSuccessContainer: c.onSuccessContainer,
            surfaceContainerLowest: c.surfaceContainerLowest,
            surfaceContainerLow: c.surfaceContainerLow,
            surfaceContainer: c.surfaceContainer,
            surfaceContainerHigh: c.surfaceContainerHigh,
            surfaceContainerHighest: c.surfaceContainerHighest,
            onSurfaceVariant: c.onSurfaceVariant,
            outline: c.outline,
            outlineVariant: c.outlineVariant,
        },
        shape: { borderRadius: 12 },
        typography: {
            fontFamily: `var(--font-google-sans), "Roboto Flex", "Segoe UI", system-ui, sans-serif`,
            h4: { fontWeight: 600, letterSpacing: -0.3 },
            h5: { fontWeight: 600, letterSpacing: -0.2 },
            h6: { fontWeight: 600, letterSpacing: -0.15 },
            subtitle1: { fontWeight: 600, letterSpacing: -0.05 },
            subtitle2: { fontWeight: 600 },
            button: { fontWeight: 600, letterSpacing: 0 },
        },
        transitions: {
            easing: {
                easeInOut: EMPHASIZED,
                easeOut: EMPHASIZED_ACCEL,
                sharp: EMPHASIZED_ACCEL,
            },
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    "::selection": { background: c.primaryContainer, color: c.onPrimaryContainer },
                    "*": {
                        scrollbarWidth: "thin",
                        scrollbarColor: `${c.outlineVariant} transparent`,
                    },
                    "*::-webkit-scrollbar": { width: 6, height: 6 },
                    "*::-webkit-scrollbar-track": { background: "transparent" },
                    "*::-webkit-scrollbar-thumb": {
                        backgroundColor: c.outlineVariant,
                        borderRadius: 999,
                    },
                },
            },
            MuiButton: {
                defaultProps: { disableElevation: true },
                variants: [
                    {
                        props: { variant: "tonal" },
                        style: {
                            backgroundColor: c.secondaryContainer,
                            color: c.onSecondaryContainer,
                            "&:hover": { backgroundColor: c.surfaceContainerHighest },
                        },
                    },
                ],
                styleOverrides: {
                    root: {
                        borderRadius: 999,
                        textTransform: "none",
                        paddingInline: 18,
                        transition: `all 180ms ${EMPHASIZED}`,
                        "&:active": { transform: "scale(0.98)", borderRadius: 10 },
                    },
                },
            },
            MuiIconButton: {
                styleOverrides: {
                    root: { transition: `all 160ms ${EMPHASIZED}`, "&:active": { transform: "scale(0.92)" } },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: { borderRadius: 8, fontWeight: 600 },
                },
            },
            MuiCard: {
                defaultProps: { elevation: 0 },
                styleOverrides: {
                    root: {
                        borderRadius: 16,
                        backgroundImage: "none",
                        border: `1px solid ${c.outlineVariant}`,
                    },
                },
            },
            MuiPaper: {
                styleOverrides: { root: { backgroundImage: "none" } },
            },
            MuiDialog: {
                styleOverrides: {
                    paper: {
                        borderRadius: 20,
                        backgroundImage: "none",
                        backgroundColor: c.surfaceContainerHigh,
                        border: `1px solid ${c.outlineVariant}`,
                    },
                },
            },
            MuiMenu: {
                styleOverrides: {
                    paper: {
                        borderRadius: 14,
                        backgroundColor: c.surfaceContainer,
                        border: `1px solid ${c.outlineVariant}`,
                    },
                    list: { padding: 6 },
                },
            },
            MuiMenuItem: {
                styleOverrides: { root: { borderRadius: 8 } },
            },
            MuiListItemButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 12,
                        transition: `background-color 180ms ${EMPHASIZED}, border-color 180ms ${EMPHASIZED}`,
                    },
                },
            },
            MuiTabs: {
                styleOverrides: {
                    indicator: { height: 2.5, borderRadius: "2px 2px 0 0" },
                },
            },
            MuiTab: {
                styleOverrides: {
                    root: { textTransform: "none", fontWeight: 600, minHeight: 40 },
                },
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: { borderRadius: 10 },
                },
            },
            MuiTooltip: {
                styleOverrides: {
                    tooltip: { borderRadius: 8, backgroundColor: c.onSurface, color: c.surface, fontSize: 12 },
                },
            },
            MuiAlert: {
                styleOverrides: { root: { borderRadius: 12 } },
            },
            MuiSnackbarContent: {
                styleOverrides: { root: { borderRadius: 12 } },
            },
            MuiFab: {
                styleOverrides: { root: { borderRadius: 16 } },
            },
        },
    });
}

const ModeContext = createContext<{ mode: PaletteMode; toggle: () => void }>({
    mode: "dark",
    toggle: () => {},
});

export const useColorMode = () => useContext(ModeContext);

export default function ThemeRegistry({ children }: { children: React.ReactNode }) {
    const [mode, setMode] = useState<PaletteMode>("dark");

    useEffect(() => {
        const stored = window.localStorage.getItem("isd_mode");
        if (stored === "light" || stored === "dark") setMode(stored);
    }, []);

    const value = useMemo(
        () => ({
            mode,
            toggle: () =>
                setMode((m) => {
                    const next = m === "dark" ? "light" : "dark";
                    window.localStorage.setItem("isd_mode", next);
                    return next;
                }),
        }),
        [mode],
    );

    const theme = useMemo(() => buildTheme(mode), [mode]);

    return (
        <AppRouterCacheProvider options={{ enableCssLayer: true }}>
            <ModeContext.Provider value={value}>
                <ThemeProvider theme={theme}>
                    <CssBaseline enableColorScheme />
                    {children}
                </ThemeProvider>
            </ModeContext.Provider>
        </AppRouterCacheProvider>
    );
}
