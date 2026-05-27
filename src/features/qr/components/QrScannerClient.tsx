"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import CameraswitchIcon from "@mui/icons-material/Cameraswitch";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { extractAssetQrToken } from "@/features/qr/utils";

export function QrScannerClient() {
  const router = useRouter();

  const scannerElementId = "gaca-qr-scanner";
  const scannerRef = useRef<{
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);

  const detectedRef = useRef(false);

  const [manualToken, setManualToken] = useState("");
  const [cameraFacingMode, setCameraFacingMode] = useState<"environment" | "user">(
    "environment",
  );
  const [loading, setLoading] = useState(true);
  const [scannerError, setScannerError] = useState("");
  const [detected, setDetected] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function startScanner() {
      try {
        setLoading(true);
        setScannerError("");

        const { Html5Qrcode } = await import("html5-qrcode");

        if (!mounted) return;

        const scanner = new Html5Qrcode(scannerElementId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: cameraFacingMode },
          {
            fps: 10,
            qrbox: {
              width: 260,
              height: 260,
            },
          },
          (decodedText) => {
            if (detectedRef.current) return;

            const token = extractAssetQrToken(decodedText);

            if (!token) {
              setScannerError("QR tidak valid.");
              return;
            }

            detectedRef.current = true;
            setDetected(true);
            router.push(`/public/assets/${encodeURIComponent(token)}`);
          },
          () => {
            // Ignore per-frame scan errors.
          },
        );

        if (mounted) {
          setLoading(false);
        }
      } catch {
        if (mounted) {
          setScannerError(
            "Kamera tidak dapat dibuka. Pastikan browser memiliki izin kamera dan halaman diakses via HTTPS atau localhost.",
          );
          setLoading(false);
        }
      }
    }

    void startScanner();

    return () => {
      mounted = false;

      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .then(() => scannerRef.current?.clear())
          .catch(() => {
            // Scanner mungkin sudah berhenti.
          });
      }
    };
  }, [cameraFacingMode, router]);

  function handleManualSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = extractAssetQrToken(manualToken);

    if (!token) {
      setScannerError("Token QR wajib diisi.");
      return;
    }

    router.push(`/public/assets/${encodeURIComponent(token)}`);
  }

  function handleSwitchCamera() {
    detectedRef.current = false;
    setDetected(false);
    setScannerError("");
    setLoading(true);
    setCameraFacingMode((current) =>
      current === "environment" ? "user" : "environment",
    );
  }

  return (
    <Stack spacing={2}>
      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent>
          <Stack spacing={2}>
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                alignItems: "center",
              }}
            >
              <QrCodeScannerIcon color="primary" />
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Scan QR Asset
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Arahkan kamera ke QR label asset untuk membuka halaman verifikasi asset.
                </Typography>
              </Box>
            </Stack>

            {scannerError ? <Alert severity="warning">{scannerError}</Alert> : null}

            <Box
              sx={{
                position: "relative",
                overflow: "hidden",
                borderRadius: 3,
                border: "1px solid",
                borderColor: "divider",
                minHeight: 320,
                bgcolor: "background.default",
                "& video": {
                  borderRadius: 3,
                },
              }}
            >
              {loading ? (
                <Stack
                  spacing={1.5}
                  sx={{
                    minHeight: 320,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CircularProgress />
                  <Typography color="text.secondary">Membuka kamera...</Typography>
                </Stack>
              ) : null}

              <Box id={scannerElementId} sx={{ width: "100%" }} />
            </Box>

            <Button
              variant="outlined"
              startIcon={<CameraswitchIcon />}
              onClick={handleSwitchCamera}
              disabled={detected}
            >
              Ganti Kamera
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined" sx={{ borderRadius: 3 }}>
        <CardContent>
          <Box component="form" onSubmit={handleManualSubmit}>
            <Stack spacing={2}>
              <Box>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                  }}
                >
                  Input Manual Token / Link QR
                </Typography>

                <Typography variant="body2" color="text.secondary">
                  Gunakan ini jika kamera tidak tersedia.
                </Typography>
              </Box>

              <TextField
                value={manualToken}
                onChange={(event) => setManualToken(event.target.value)}
                label="Token atau URL QR"
                placeholder="https://.../public/assets/token"
                multiline
                minRows={2}
              />

              <Box>
                <Button type="submit" variant="contained">
                  Buka Verifikasi Asset
                </Button>
              </Box>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Stack>
  );
}