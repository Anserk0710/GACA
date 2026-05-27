"use client";

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
    cssVariables: true,

    palette: {
        primary: {
            main: "#0F3D5E",
            light: "#E8F1F7",
        },
        secondary: {
            main: "#00A6A6",
        },
        success: {
            main: "#2E7D32",
        },
        warning: {
            main: "#ED6C02",
        },
        error: {
            main: "#D32F2F",
        },
        info: {
            main: "#0288D1",
        },
        background: {
            default: "#F5F7FA",
            paper: "#FFFFFF",
        },
    },

    typography: {
        fontFamily: "var(--font-roboto), Arial, sans-serif",
        h1: {
            fontWeight: 700,
        },
        h2: {
            fontWeight: 700,
        },
        h3: {
            fontWeight: 700,
        },
        h4: {
            fontWeight: 700,
        },
        h5: {
            fontWeight: 600,
        },
        h6: {
            fontWeight: 600,
        },
        button: {
            textTransform: "none",
            fontWeight: 600,
        },
    },

    shape: {
        borderRadius: 8,
    },

    components: {
        MuiCard: {
            styleOverrides: {
                root: {
                    borderRadius: 12,
                    boxShadow: "0 8px 24px rgba(15, 61, 94, 0.08)",
                },
            },
        },

        MuiButton: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                },
            },
        },

        MuiTextField: {
            defaultProps: {
                size: "small",
            },
        },

        MuiOutlinedInput: {
            styleOverrides: {
                root: {
                    borderRadius: 8,
                },
            },
        },
    },
});