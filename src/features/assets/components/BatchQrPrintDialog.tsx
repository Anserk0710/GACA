"use client";

import { useRef, useState } from "react";
import { Alert, App, Modal, Skeleton } from "antd";
import { NiimbotPrint } from "@/features/qr/components/NiimbotPrint";
import QRCode from "react-qr-code";
import { PrinterIcon } from "@phosphor-icons/react/dist/csr/Printer";

import type { BatchAssetQrLabel } from "@/features/qr/actions";
import styles from "./assets.module.css";

type BatchQrPrintDialogProps = {
  open: boolean;
  loading: boolean;
  labels: BatchAssetQrLabel[];
  missingCount: number;
  generatedCount: number;
  onClose: () => void;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function chunk<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

export function BatchQrPrintDialog({
  open,
  loading,
  labels,
  missingCount,
  generatedCount,
  onClose,
}: BatchQrPrintDialogProps) {
  const [printing, setPrinting] = useState(false);
  const { message } = App.useApp();
  const previewRef = useRef<HTMLDivElement | null>(null);

  function handlePrint() {
    if (!labels.length || !previewRef.current) return;

    const svgById = new Map<string, string>();
    for (const label of labels) {
      const container = previewRef.current.querySelector(
        `[data-qr-id="${label.assetId}"]`,
      );
      const svgMarkup = container?.querySelector("svg")?.outerHTML;
      if (svgMarkup) {
        svgById.set(label.assetId, svgMarkup);
      }
    }

    const printable = labels.filter((label) => svgById.has(label.assetId));
    if (printable.length === 0) {
      message.error("Label QR belum siap untuk dicetak");
      return;
    }

    const printWindow = window.open("", "_blank", "width=900,height=720");
    if (!printWindow) {
      message.error(
        "Popup print diblokir browser. Izinkan popup untuk mencetak label",
      );
      return;
    }

    const sheetsHtml = chunk(printable, 10)
      .map((pageLabels) => {
        const itemsHtml = pageLabels
          .map((label) => {
            const svgMarkup = svgById.get(label.assetId) ?? "";
            return `
              <div class="label">
                <div class="qr-box">${svgMarkup}</div>
                <div class="content">
                  <div class="code">${escapeHtml(label.assetCode)}</div>
                  <div class="name">${escapeHtml(label.assetName)}</div>
                  <div class="department">${escapeHtml(label.departmentName || "") || "&nbsp;"}</div>
                  <div class="hint">Pindai untuk detail aset</div>
                </div>
              </div>
            `;
          })
          .join("");
        return `<div class="sheet">${itemsHtml}</div>`;
      })
      .join("");

    const printHtml = `
      <!doctype html>
      <html lang="id">
        <head>
          <meta charset="utf-8" />
          <title>Cetak Label QR Massal (${printable.length})</title>
          <style>
            @page {
              size: 135mm 195mm;
              margin: 0;
            }
            * { box-sizing: border-box; }
            html, body {
              margin: 0;
              padding: 0;
              background: #ffffff;
              font-family: Arial, Helvetica, sans-serif;
              color: #000000;
            }
            .sheet {
              width: 135mm;
              height: 195mm;
              padding: 4mm 3mm;
              display: grid;
              grid-template-columns: repeat(2, 64mm);
              grid-auto-rows: 32.8mm;
              gap: 3mm 1mm;
              align-content: start;
              page-break-after: always;
              break-after: page;
            }
            .sheet:last-child {
              page-break-after: auto;
              break-after: auto;
            }
            .label {
              width: 64mm;
              height: 32.8mm;
              padding: 2mm;
              border: 0.2mm dashed #d0d7de;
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
            }
            .qr-box svg {
              width: 23mm !important;
              height: 23mm !important;
              display: block;
            }
            .content {
              min-width: 0;
              display: flex;
              flex-direction: column;
              justify-content: center;
              gap: 0.7mm;
              overflow: hidden;
            }
            .code {
              font-size: 7.2pt;
              font-weight: 800;
              line-height: 1.1;
              word-break: break-word;
            }
            .name {
              font-size: 6pt;
              font-weight: 600;
              line-height: 1.15;
              max-height: 7mm;
              overflow: hidden;
              word-break: break-word;
            }
            .department {
              font-size: 5.6pt;
              font-weight: 600;
              line-height: 1.1;
              max-height: 4.8mm;
              overflow: hidden;
              word-break: break-word;
            }
            .hint {
              font-size: 5pt;
              line-height: 1;
              color: #444444;
            }
            @media print {
              .label { border: none; }
            }
          </style>
        </head>
        <body>${sheetsHtml}</body>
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

  return (
    <Modal
      open={open}
      title="Cetak label QR massal"
      width={680}
      onCancel={() => {
        if (!printing) onClose();
      }}
      closable={!printing}
      cancelButtonProps={{ disabled: printing }}
      onOk={handlePrint}
      okText="Cetak biasa"
      cancelText="Tutup"
      okButtonProps={{
        disabled: printing || loading || labels.length === 0,
        icon: <PrinterIcon size={16} aria-hidden="true" />,
      }}
    >
      <div className="stack">
        {loading ? (
          <Skeleton active paragraph={{ rows: 5 }} />
        ) : (
          <>
            {generatedCount > 0 && (
              <Alert
                type="success"
                showIcon
                title={`${generatedCount} kode QR baru otomatis dibuat untuk aset terpilih.`}
              />
            )}
            {missingCount > 0 && (
              <Alert
                type="info"
                showIcon
                title={`${missingCount} aset belum memiliki kode QR sehingga dilewati.`}
              />
            )}
            {labels.length > 0 && (
              <NiimbotPrint
                labels={labels}
                preview={previewRef}
                onBusy={setPrinting}
              />
            )}
            {labels.length === 0 ? (
              <Alert
                type="warning"
                showIcon
                title="Tidak ada label QR yang siap dicetak dari pilihan ini."
              />
            ) : (
              <div ref={previewRef} className={styles.qrPreviewGrid}>
                {labels.map((label) => (
                  <div
                    key={label.assetId}
                    data-qr-id={label.assetId}
                    className={styles.qrPreviewCard}
                  >
                    <QRCode value={label.qrValue} size={64} />
                    <div className={styles.qrPreviewMeta}>
                      <span className={styles.qrPreviewCode}>
                        {label.assetCode}
                      </span>
                      <span className={styles.qrPreviewName}>
                        {label.assetName}
                      </span>
                      <span className={styles.qrPreviewDept}>
                        {label.departmentName || "—"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
