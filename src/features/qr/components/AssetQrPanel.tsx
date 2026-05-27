"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import QRCode from "react-qr-code";

import AutorenewIcon from "@mui/icons-material/Autorenew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import PrintIcon from "@mui/icons-material/Print";
import QrCode2Icon from "@mui/icons-material/QrCode2";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import {
  generateAssetQr,
  getAssetQr,
  regenerateAssetQr,
  type AssetQrData,
} from "@/features/qr/actions";

type AssetQrPanelProps = {
  assetId: string;
  assetCode: string;
  assetName: string;
  departmentName?: string | null;
  canManage: boolean;
};

function formatDateTime(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function AssetQrPanel({
  assetId,
  assetCode,
  assetName,
  departmentName,
  canManage,
}: AssetQrPanelProps) {
  const [qr, setQr] = useState<AssetQrData | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [isPending, startTransition] = useTransition();

  const printQrRef = useRef<HTMLDivElement | null>(null);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: "success" | "error";
    message: string;
  }>({
    open: false,
    severity: "success",
    message: "",
  });

  function showMessage(severity: "success" | "error", message: string) {
    setSnackbar({ open: true, severity, message });
  }

  useEffect(() => {
    let active = true;

    void (async () => {
      setLoadingInitial(true);

      const result = await getAssetQr(assetId);

      if (!active) return;

      if (!result.success) {
        showMessage("error", result.message);
        setLoadingInitial(false);
        return;
      }

      setQr(result.data ?? null);
      setLoadingInitial(false);
    })();

    return () => {
      active = false;
    };
  }, [assetId]);

  function handleGenerate() {
    startTransition(() => {
      void (async () => {
        const result = await generateAssetQr(assetId);

        if (!result.success || !result.data) {
          showMessage(
            "error",
            result.success ? "QR Code gagal dibuat." : result.message,
          );
          return;
        }

        setQr(result.data);
        showMessage("success", result.message);
      })();
    });
  }

  function handleRegenerate() {
    startTransition(() => {
      void (async () => {
        const result = await regenerateAssetQr(assetId);

        if (!result.success || !result.data) {
          showMessage(
            "error",
            result.success ? "QR Code gagal dibuat ulang." : result.message,
          );
          return;
        }

        setQr(result.data);
        showMessage("success", result.message);
      })();
    });
  }

  async function handleCopy() {
    if (!qr) return;

    try {
      await navigator.clipboard.writeText(qr.qrValue);
      showMessage("success", "Link QR berhasil disalin.");
    } catch {
      showMessage("error", "Link QR gagal disalin.");
    }
  }

  function handlePrint() {
    if (!qr) return;

    const qrSvg = printQrRef.current?.querySelector("svg")?.outerHTML;

    if (!qrSvg) {
      showMessage("error", "QR belum siap untuk dicetak.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=900,height=700");

    if (!printWindow) {
      showMessage(
        "error",
        "Popup print diblokir browser. Izinkan popup untuk mencetak label.",
      );
      return;
    }

    const safeAssetCode = escapeHtml(assetCode);
    const safeAssetName = escapeHtml(assetName);
    const safeDepartmentName = escapeHtml(departmentName || "");

    const printHtml = `
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Print QR Label - ${safeAssetCode}</title>
          <style>
            @page {
              size: 135mm 195mm;
              margin: 0;
            }

            * {
              box-sizing: border-box;
            }

            html,
            body {
              width: 135mm;
              height: 195mm;
              margin: 0;
              padding: 0;
              background: #ffffff;
              font-family: Arial, Helvetica, sans-serif;
              color: #000000;
            }

            .sheet {
              position: relative;
              width: 135mm;
              height: 195mm;
              margin: 0;
              padding: 0;
              background: #ffffff;
              overflow: hidden;
            }

            .label {
              position: absolute;
              top: 0;
              left: 0;
              width: 64mm;
              height: 32.8mm;
              border: none;
              border-radius: 0;
              padding: 2mm;
              display: grid;
              grid-template-columns: 24mm 1fr;
              column-gap: 2mm;
              align-items: center;
              overflow: hidden;
              background: #ffffff;
            }

            .qr-box {
              width: 24mm;
              height: 24mm;
              display: flex;
              align-items: center;
              justify-content: center;
              border: none;
              padding: 0;
              background: #ffffff;
            }

            .qr-box svg {
              width: 23mm !important;
              height: 23mm !important;
              display: block;
            }

            .content {
              min-width: 0;
              height: 100%;
              display: flex;
              flex-direction: column;
              justify-content: center;
              gap: 0.7mm;
              overflow: hidden;
            }

            .title {
              font-size: 6.5pt;
              font-weight: 800;
              line-height: 1;
              letter-spacing: 0.2px;
            }

            .code {
              font-size: 7.3pt;
              font-weight: 800;
              line-height: 1.1;
              word-break: break-word;
            }

            .name {
              font-size: 6pt;
              font-weight: 600;
              line-height: 1.1;
              max-height: 7mm;
              overflow: hidden;
              word-break: break-word;
            }

            .department {
              font-size: 5.7pt;
              font-weight: 600;
              line-height: 1.1;
              max-height: 5mm;
              overflow: hidden;
              word-break: break-word;
            }

            .hint {
              font-size: 5pt;
              line-height: 1;
            }

            @media print {
              html,
              body {
                width: 135mm;
                height: 195mm;
                margin: 0 !important;
                padding: 0 !important;
              }

              .sheet {
                width: 135mm;
                height: 195mm;
              }

              .label {
                top: 0;
                left: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="sheet">
            <div class="label">
              <div class="qr-box">
                ${qrSvg}
              </div>

              <div class="content">
                <div class="code">${safeAssetCode}</div>
                <div class="name">${safeAssetName}</div>
                <div class="department">${safeDepartmentName || "&nbsp;"}</div>
                <div class="hint">Scan untuk detail asset</div>
              </div>
            </div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(printHtml);
    printWindow.document.close();

    window.setTimeout(() => {
      printWindow.focus();
      printWindow.print();
    }, 350);
  }

  if (loadingInitial) {
    return (
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }} >
            <CircularProgress size={20} />
            <Typography>Memuat QR Code...</Typography>
          </Stack>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Stack spacing={2}>
        {!qr ? (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2} sx={{ alignItems: "flex-start" }}>
                <QrCode2Icon color="primary" sx={{ fontSize: 48 }} />

                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    QR Code belum dibuat
                  </Typography>

                  <Typography color="text.secondary">
                    Generate QR Code agar asset dapat dibuka melalui scan QR.
                    Route hasil scan tetap membutuhkan login dan permission.
                  </Typography>
                </Box>

                {canManage ? (
                  <Button
                    variant="contained"
                    startIcon={<QrCode2Icon />}
                    onClick={handleGenerate}
                    disabled={isPending}
                  >
                    {isPending ? "Membuat QR..." : "Generate QR"}
                  </Button>
                ) : (
                  <Alert severity="info">
                    Anda hanya dapat melihat QR yang sudah dibuat oleh Admin GA.
                  </Alert>
                )}
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Stack spacing={2}>
            <Card variant="outlined" sx={{ borderRadius: 3 }}>
              <CardContent>
                <Stack
                  direction={{ xs: "column", md: "row" }}
                  spacing={3}
                  sx={{
                    alignItems: {
                      xs: "stretch",
                      md: "center",
                    },
                    justifyContent: "space-between",
                  }}
                >
                  <Stack spacing={2} sx={{ alignItems: "center" }}>
                    <Paper
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 3,
                        bgcolor: "white",
                      }}
                    >
                      <QRCode value={qr.qrValue} size={220} />
                    </Paper>

                    <Typography variant="caption" color="text.secondary">
                      Generated: {formatDateTime(qr.generatedAt)}
                    </Typography>

                    {qr.generatedByName ? (
                      <Typography variant="caption" color="text.secondary">
                        Oleh: {qr.generatedByName}
                      </Typography>
                    ) : null}
                  </Stack>

                  <Stack spacing={2} sx={{ flex: 1 }}>
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 800 }}>
                        {assetCode}
                      </Typography>

                      <Typography color="text.secondary">{assetName}</Typography>
                    </Box>

                    <Divider />

                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        QR Value
                      </Typography>

                      <Typography
                        variant="body2"
                        sx={{
                          wordBreak: "break-all",
                          fontFamily: "monospace",
                        }}
                      >
                        {qr.qrValue}
                      </Typography>
                    </Box>

                    <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                      <Button
                        variant="outlined"
                        startIcon={<ContentCopyIcon />}
                        onClick={handleCopy}
                      >
                        Copy Link
                      </Button>

                      <Button
                        variant="outlined"
                        startIcon={<PrintIcon />}
                        onClick={handlePrint}
                      >
                        Print Label
                      </Button>

                      {canManage ? (
                        <Button
                          color="warning"
                          variant="outlined"
                          startIcon={<AutorenewIcon />}
                          onClick={handleRegenerate}
                          disabled={isPending}
                        >
                          Regenerate
                        </Button>
                      ) : null}
                    </Stack>

                    <Alert severity="info">
                      QR tetap membuka asset yang sama walaupun lokasi atau PIC
                      asset berubah. Jika QR di-regenerate, QR lama akan menjadi
                      tidak valid.
                    </Alert>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>

            <Box
              ref={printQrRef}
              sx={{
                position: "fixed",
                left: -9999,
                top: -9999,
                width: 0,
                height: 0,
                overflow: "hidden",
              }}
              aria-hidden="true"
            >
              <QRCode value={qr.qrValue} size={180} />
            </Box>
          </Stack>
        )}
      </Stack>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}