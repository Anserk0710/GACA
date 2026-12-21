"use client";
import { Alert, Button, Card, Input, Spin } from "antd";
import { CameraRotateIcon } from "@phosphor-icons/react/dist/csr/CameraRotate";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { extractAssetQrToken } from "@/features/qr/utils";

export function QrScannerClient({
  onScan,
}: {
  onScan?: (token: string) => void;
}) {
  const router = useRouter();

  const openToken = useCallback(
    (token: string) => {
      if (onScan) onScan(token);
      else router.push("/public/assets/" + encodeURIComponent(token));
    },
    [onScan, router],
  );
  const scannerElementId = "gaca-qr-scanner";
  const scannerRef = useRef<{
    isScanning: boolean;
    stop: () => Promise<void>;
    clear: () => void;
  } | null>(null);

  const detectedRef = useRef(false);

  const [manualToken, setManualToken] = useState("");
  const [cameraFacingMode, setCameraFacingMode] = useState<
    "environment" | "user"
  >("environment");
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
            qrbox: (w, h) => {
              const size = Math.min(260, Math.floor(Math.min(w, h) * 0.8));
              return { width: size, height: size };
            },
          },
          (decodedText) => {
            if (!mounted || detectedRef.current) return;

            const token = extractAssetQrToken(decodedText);

            if (!token) {
              setScannerError("QR tidak valid.");
              return;
            }

            detectedRef.current = true;
            setDetected(true);
            openToken(token);
          },
          () => {
            // Ignore per-frame scan errors.
          },
        );

        if (!mounted) {
          await scanner.stop();
          scanner.clear();
        } else {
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

      const scanner = scannerRef.current;
      if (scanner?.isScanning) {
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {
            // Scanner mungkin sudah berhenti.
          });
      }
    };
  }, [cameraFacingMode, openToken]);

  function handleManualSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const token = extractAssetQrToken(manualToken);

    if (!token) {
      setScannerError("Token QR wajib diisi.");
      return;
    }

    openToken(token);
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
    <div className="fields">
      <Card title="Pindai label aset">
        <div className="stack">
          <p className="muted">Arahkan kamera ke kode QR pada label aset.</p>
          {scannerError && <Alert type="warning" title={scannerError} />}
          {loading && <Spin aria-label="Membuka kamera" />}
          <div
            className="panel"
            style={{ overflow: "hidden" }}
            id={scannerElementId}
          />
          <Button
            icon={<CameraRotateIcon size={20} />}
            onClick={handleSwitchCamera}
            disabled={detected || loading}
          >
            Ganti kamera
          </Button>
        </div>
      </Card>
      <Card title="Masukkan kode secara manual" style={{ alignSelf: "start" }}>
        <form className="stack" onSubmit={handleManualSubmit}>
          <label htmlFor="token">Token atau tautan QR</label>
          <Input.TextArea
            id="token"
            value={manualToken}
            onChange={(e) => setManualToken(e.target.value)}
            rows={3}
          />
          <Button
            type="primary"
            htmlType="submit"
            icon={<QrCodeIcon size={20} />}
          >
            Verifikasi aset
          </Button>
        </form>
      </Card>
    </div>
  );
}
