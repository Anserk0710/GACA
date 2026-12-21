import type { Metadata } from "next";
import { Alert, Button, Card, Descriptions, Result } from "antd";
import { CheckCircleIcon } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { WarningCircleIcon } from "@phosphor-icons/react/dist/ssr/WarningCircle";
import {
  formatAssetCondition,
  formatAssetStatus,
} from "@/features/assets/utils/asset-labels";
import { getPublicAssetByQrToken } from "@/features/qr/actions";

export const metadata: Metadata = {
  title: "GACA Asset Verification",
  robots: {
    index: false,
    follow: false,
  },
};

type PublicAssetPageProps = {
  params: Promise<{
    token: string;
  }>;
};

export default async function PublicAssetPage({
  params,
}: PublicAssetPageProps) {
  const { token } = await params;

  const result = await getPublicAssetByQrToken(decodeURIComponent(token));

  return (
    <main
      style={{ maxWidth: 600, margin: "auto", padding: "32px 16px" }}
      className="stack"
    >
      <h1>GACA · Verifikasi aset</h1>
      <Card>
        {!result.success ? (
          <Result
            icon={<WarningCircleIcon size={56} color="#b52f36" />}
            title="QR aset tidak valid"
            subTitle={result.message}
            extra={<Button href="/login">Masuk</Button>}
          />
        ) : (
          <div className="stack">
            <div className="row">
              <CheckCircleIcon color="#14714f" size={36} />
              <h2>Aset terverifikasi</h2>
            </div>
            <Descriptions
              bordered
              size="small"
              column={1}
              items={Object.entries({
                "Kode aset": result.data.assetCode,
                "Nama aset": result.data.assetName,
                Kategori:
                  result.data.categoryCode + " · " + result.data.categoryName,
                Tipe: result.data.typeCode + " · " + result.data.typeName,
                Cabang: result.data.branchCode + " · " + result.data.branchName,
                Departemen: result.data.departmentCode
                  ? result.data.departmentCode +
                    " · " +
                    result.data.departmentName
                  : "-",
                Status: formatAssetStatus(result.data.status),
                Kondisi: formatAssetCondition(result.data.condition),
              }).map(([label, value]) => ({
                key: label,
                label,
                children: value || "-",
              }))}
            />
            <Alert
              type="info"
              title="Hanya pengguna yang berwenang dapat melihat detail internal."
            />
            {result.data.canViewInternalDetail ? (
              <Button type="primary" href={"/assets/" + result.data.assetId}>
                Buka detail internal
              </Button>
            ) : (
              <Button href="/login">Masuk untuk melihat detail internal</Button>
            )}
          </div>
        )}
      </Card>
    </main>
  );
}
