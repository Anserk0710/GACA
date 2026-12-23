"use client";
import { Alert, App, Button, Card, Popconfirm, Skeleton } from "antd";
import { QrCodeIcon } from "@phosphor-icons/react/dist/csr/QrCode";
import { CopyIcon } from "@phosphor-icons/react/dist/csr/Copy";
import { PrinterIcon } from "@phosphor-icons/react/dist/csr/Printer";
import { ArrowsClockwiseIcon } from "@phosphor-icons/react/dist/csr/ArrowsClockwise";

import { useEffect, useRef, useState, useTransition } from "react";
import { NiimbotPrint } from "@/features/qr/components/NiimbotPrint";
import QRCode from "react-qr-code";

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

  const [printing, setPrinting] = useState(false);
  const { message } = App.useApp();
  useEffect(() => {
    let active = true;

    void (async () => {
      setLoadingInitial(true);

      const result = await getAssetQr(assetId);

      if (!active) return;

      if (!result.success) {
        message.error(result.message);
        setLoadingInitial(false);
        return;
      }

      setQr(result.data ?? null);
      setLoadingInitial(false);
    })();

    return () => {
      active = false;
    };
  }, [assetId, message]);

  function handleGenerate() {
    startTransition(async () => {
      const result = await generateAssetQr(assetId);

      if (!result.success || !result.data) {
        message.error(
          result.success ? "QR Code gagal dibuat." : result.message,
        );
        return;
      }

      setQr(result.data);
      message.success(result.message);
    });
  }

  function handleRegenerate() {
    startTransition(async () => {
      const result = await regenerateAssetQr(assetId);

      if (!result.success || !result.data) {
        message.error(
          result.success ? "QR Code gagal dibuat ulang." : result.message,
        );
        return;
      }

      setQr(result.data);
      message.success(result.message);
    });
  }

  async function handleCopy() {
    if (!qr) return;

    try {
      await navigator.clipboard.writeText(qr.qrValue);
      message.success("Link QR berhasil disalin.");
    } catch {
      message.error("Link QR gagal disalin.");
    }
  }

  function handlePrint() {
    if (!qr) return;

    const qrSvg = printQrRef.current?.querySelector("svg")?.outerHTML;

    if (!qrSvg) {
      message.error("QR belum siap untuk dicetak.");
      return;
    }

    const printWindow = window.open("", "_blank", "width=900,height=700");

    if (!printWindow) {
      message.error(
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
                <div class="hint">Pindai untuk detail aset</div>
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

  if (loadingInitial) return <Skeleton active />;
  if (!qr)
    return (
      <Card title="Belum ada kode QR">
        <div className="stack">
          {canManage ? (
            <>
              <p>Buat label QR untuk membuka halaman verifikasi aset.</p>
              <Button
                type="primary"
                icon={<QrCodeIcon size={20} />}
                loading={isPending}
                onClick={handleGenerate}
              >
                Buat kode QR
              </Button>
            </>
          ) : (
            <Alert type="info" title="Kode QR belum dibuat oleh Admin GA." />
          )}
        </div>
      </Card>
    );
  return (
    <Card>
      <div className="row" style={{ gap: 32 }}>
        <div className="stack" style={{ alignItems: "center", margin: "auto" }}>
          <QRCode
            value={qr.qrValue}
            size={220}
            style={{ maxWidth: "100%", height: "auto" }}
          />
          <small className="muted">
            {formatDateTime(qr.generatedAt)} {qr.generatedByName}
          </small>
        </div>
        <div
          className="stack"
          style={{ flex: "1 1 300px", overflowWrap: "anywhere" }}
        >
          <h2 className="asset-code">{assetCode}</h2>
          <p>{assetName}</p>
          <p className="muted">{qr.qrValue}</p>
          <div className="row">
            <Button icon={<CopyIcon size={18} />} onClick={handleCopy}>
              Salin tautan
            </Button>
            <Button
              disabled={printing}
              icon={<PrinterIcon size={18} />}
              onClick={handlePrint}
            >
              Cetak biasa
            </Button>
            {canManage && (
              <Popconfirm
                title="Ganti kode QR?"
                description="Label lama tidak dapat digunakan lagi."
                onConfirm={handleRegenerate}
                okText="Ganti"
                cancelText="Batal"
              >
                <Button
                  icon={<ArrowsClockwiseIcon size={18} />}
                  disabled={printing}
                  loading={isPending}
                >
                  Buat ulang
                </Button>
              </Popconfirm>
            )}
          </div>
          {!isPending && (
            <NiimbotPrint
              labels={[
                {
                  assetCode,
                  assetName,
                  departmentName: departmentName ?? null,
                },
              ]}
              preview={printQrRef}
              onBusy={setPrinting}
            />
          )}
          <Alert
            type="info"
            title="Kode QR tetap berlaku jika lokasi atau PIC berubah. Membuat kode baru menonaktifkan label lama."
          />
        </div>
        <div hidden ref={printQrRef}>
          <QRCode value={qr.qrValue} size={180} />
        </div>
      </div>
    </Card>
  );
}
