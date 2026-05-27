import { notFound } from "next/navigation";

import { getTransferDetail } from "@/features/transfers/actions";
import { TransferPrintClient } from "@/features/transfers/components/TransferPrintClient";
import { requirePermission } from "@/lib/auth/require-permission";

type TransferPrintPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export const metadata = {
  title: "PDF Serah Terima Asset",
  robots: {
    index: false,
    follow: false,
  },
};

function PrintErrorPage({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#F5F7FA",
        padding: 24,
        fontFamily: "Arial, Helvetica, sans-serif",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 560,
          background: "#FFFFFF",
          border: "1px solid #E0E0E0",
          borderRadius: 16,
          padding: 24,
          boxShadow: "0 10px 30px rgba(15, 61, 94, 0.08)",
        }}
      >
        <h1
          style={{
            margin: 0,
            fontSize: 22,
            lineHeight: 1.3,
            color: "#1F2937",
          }}
        >
          {title}
        </h1>

        <p
          style={{
            marginTop: 12,
            marginBottom: 0,
            fontSize: 15,
            lineHeight: 1.6,
            color: "#6B7280",
          }}
        >
          {message}
        </p>
      </section>
    </main>
  );
}

export default async function TransferPrintPage({
  params,
}: TransferPrintPageProps) {
  const { id } = await params;

  await requirePermission("transfers_pdf");

  const transfer = await getTransferDetail(id);

  if (!transfer) {
    notFound();
  }

  if (transfer.status !== "COMPLETED") {
    return (
      <PrintErrorPage
        title="Dokumen belum bisa dicetak"
        message="PDF serah terima hanya dapat dicetak setelah transfer berstatus COMPLETED."
      />
    );
  }

  if (!transfer.publicDocument || transfer.publicDocument.revokedAt) {
    return (
      <PrintErrorPage
        title="Dokumen public tidak aktif"
        message="Dokumen public belum tersedia atau link public sudah dinonaktifkan. Silakan kembali ke detail transfer dan generate dokumen melalui tombol PDF Serah Terima."
      />
    );
  }

  return <TransferPrintClient transfer={transfer} />;
}