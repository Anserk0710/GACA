import { Button, Result } from "antd";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import { QrCodeIcon } from "@phosphor-icons/react/dist/ssr/QrCode";

export function InvalidQrState({
  message = "Kode QR tidak valid atau tidak terdaftar.",
}: {
  message?: string;
}) {
  return (
    <Result
      icon={<WarningCircleIcon size={60} color="#b52f36" />}
      title="Kode QR tidak valid"
      subTitle={message}
      extra={
        <div className="row" style={{ justifyContent: "center" }}>
          <Button
            href="/qr/scan"
            type="primary"
            icon={<QrCodeIcon size={20} />}
          >
            Pindai ulang
          </Button>
          <Button href="/assets">Kembali ke daftar aset</Button>
        </div>
      }
    />
  );
}
