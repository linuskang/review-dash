"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Box, Link, Typography } from "@mui/material";

/** Strip HTML comments outside fenced/inline code blocks, matching GitHub's rendering. */
function stripHtmlComments(md: string): string {
    return md
        .replace(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]*`)|<!--[\s\S]*?-->/g, (match, code) =>
            code ? code : "",
        )
        .replace(/\n{3,}/g, "\n\n")
        .trim();
}

/** Lightweight GitHub-flavored markdown renderer with M3 styling. */
export default function Markdown({ children }: { children: string }) {
    const cleaned = stripHtmlComments(children);

    return (
        <Box
            sx={{
                typography: "body2",
                wordBreak: "break-word",
                "& a": { color: "primary.main", overflowWrap: "anywhere" },
                "& p": { mt: 0, mb: 1.25, "&:last-child": { mb: 0 } },
                "& ul, & ol": { pl: 2.5, my: 0.75 },
                "& ul.contains-task-list": { listStyle: "none", pl: 0.25 },
                "& li": { mb: 0.35 },
                "& li.task-list-item": { listStyle: "none" },
                "& code": {
                    fontFamily: "ui-monospace, SFMono-Regular, monospace",
                    fontSize: "0.85em",
                    bgcolor: "surfaceContainerHighest",
                    px: 0.6,
                    py: 0.2,
                    borderRadius: 1,
                },
                "& pre": {
                    bgcolor: "surfaceContainerHighest",
                    p: 1.5,
                    my: 1,
                    borderRadius: 2,
                    overflow: "auto",
                    "& code": { bgcolor: "transparent", p: 0 },
                },
                "& blockquote": {
                    m: 0,
                    my: 1,
                    pl: 1.5,
                    borderLeft: "3px solid",
                    borderColor: "outlineVariant",
                    color: "text.secondary",
                },
                "& table": {
                    width: "100%",
                    borderCollapse: "collapse",
                    my: 1,
                    fontSize: "0.85em",
                },
                "& th, & td": {
                    border: "1px solid",
                    borderColor: "outlineVariant",
                    px: 1.25,
                    py: 0.75,
                    textAlign: "left",
                },
                "& th": {
                    bgcolor: "surfaceContainer",
                    fontWeight: 600,
                },
                "& input[type=checkbox]": {
                    accentColor: "var(--mui-palette-primary-main, #818CF8)",
                    mr: 0.75,
                    verticalAlign: "middle",
                },
                "& hr": { border: "none", borderTop: "1px solid", borderColor: "outlineVariant", my: 2 },
                "& img": { maxWidth: "100%", borderRadius: 2 },
                "& > :first-child": { mt: 0 },
                "& > :last-child": { mb: 0 },
            }}
        >
            <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                    a: ({ href, children }) => (
                        <Link href={href} target="_blank" rel="noreferrer">
                            {children}
                        </Link>
                    ),
                    h1: ({ children }) => (
                        <Typography variant="h6" sx={{ mt: 2, mb: 0.75, fontWeight: 700 }}>
                            {children}
                        </Typography>
                    ),
                    h2: ({ children }) => (
                        <Typography variant="subtitle1" sx={{ mt: 1.75, mb: 0.5, fontWeight: 700 }}>
                            {children}
                        </Typography>
                    ),
                    h3: ({ children }) => (
                        <Typography variant="subtitle2" sx={{ mt: 1.5, mb: 0.5, fontWeight: 700 }}>
                            {children}
                        </Typography>
                    ),
                }}
            >
                {cleaned}
            </ReactMarkdown>
        </Box>
    );
}
