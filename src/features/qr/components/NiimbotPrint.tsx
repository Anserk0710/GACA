"use client";

import { useState, type RefObject } from "react";
import Script from "next/script";
import { App, Button, Select } from "antd";
import { BluetoothIcon } from "@phosphor-icons/react/dist/csr/Bluetooth";
import { printLabels, renderLabel, rolls, type Label } from "../niimbot";

type Props = {
  labels: Label[];
  preview: RefObject<HTMLDivElement | null>;
  onBusy: (busy: boolean) => void;
};

export function NiimbotPrint({ labels, preview, onBusy }: Props) {
  const { message } = App.useApp();
  const [size, setSize] = useState(0);
  const [status, setStatus] = useState("");

  async function print() {
    if (!window.isSecureContext)
      return message.error("Buka GACA melalui HTTPS atau localhost.");
    if (!("bluetooth" in navigator))
      return message.error(
        "Aktifkan Web Bluetooth di browser atau gunakan Chrome Android.",
      );
    const driver = window.Niimbot;
    if (!driver)
      return message.error("Driver NIIMBOT belum dimuat. Muat ulang halaman.");
    const codes = preview.current?.querySelectorAll("svg");
    if (!codes || codes.length !== labels.length)
      return message.error("Pratinjau QR belum lengkap.");

    onBusy(true);
    setStatus("Menghubungkan…");
    try {
      const images = labels.map((label, index) =>
        renderLabel(label, codes[index], rolls[size]),
      );
      await printLabels(driver, images, rolls[size], setStatus);
      message.success(`${labels.length} label selesai dicetak di D11_H.`);
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotFoundError") {
        message.info("Printer tidak ditemukan atau pemilihan dibatalkan.");
      } else {
        message.error({
          content: `Periksa koneksi dan label yang sudah keluar sebelum mencetak ulang. ${error instanceof Error ? error.message : ""}`,
          duration: 10,
        });
      }
    } finally {
      setStatus("");
      onBusy(false);
    }
  }

  return (
    <div className="row">
      <Script src="/vendor/niimbot/niimbot-2.7.0.js" />
      <Select
        aria-label="Ukuran label NIIMBOT D11_H"
        value={size}
        onChange={setSize}
        disabled={!!status}
        options={rolls.map(({ label }, value) => ({ label, value }))}
      />
      <Button
        type="primary"
        icon={<BluetoothIcon size={18} />}
        loading={!!status}
        onClick={print}
      >
        {status ||
          (labels.length === 1
            ? "Cetak D11_H"
            : `Cetak ${labels.length} label D11_H`)}
      </Button>
    </div>
  );
}
