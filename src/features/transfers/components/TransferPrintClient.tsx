"use client";

import { useEffect } from "react";
import QRCode from "react-qr-code";

import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import GlobalStyles from "@mui/material/GlobalStyles";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import type { TransferDetail } from "@/features/transfers/actions";

type TransferPrintClientProps = {
  transfer: TransferDetail;
};

function formatDate(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
  }).format(new Date(value));
}

function getDayName(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
  }).format(new Date(value));
}

function getYear(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    year: "numeric",
  }).format(new Date(value));
}

function getSignatureByRole(
  transfer: TransferDetail,
  role: "OLD_PIC" | "NEW_PIC",
) {
  return transfer.signatures.find(
    (signature) => signature.signatureRole === role,
  );
}

export function TransferPrintClient({ transfer }: TransferPrintClientProps) {
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      window.print();
    }, 500);

    return () => window.clearTimeout(timeout);
  }, []);

  const oldPicSignature = getSignatureByRole(transfer, "OLD_PIC");
  const newPicSignature = getSignatureByRole(transfer, "NEW_PIC");

  const documentDate =
    transfer.completedAt ??
    transfer.receivedAt ??
    transfer.releasedAt ??
    transfer.requestedAt;

  const publicDocumentUrl = transfer.publicDocument?.publicUrl ?? null;

  return (
    <>
      <GlobalStyles
        styles={{
          "@page": {
            size: "A4",
            margin: 0,
          },
          "@media print": {
            "html, body": {
              width: "210mm",
              minHeight: "297mm",
              margin: 0,
              padding: 0,
              background: "#fff !important",
              overflow: "visible !important",
            },
            ".no-print": {
              display: "none !important",
            },
            ".print-document": {
              margin: "0 !important",
              boxShadow: "none !important",
            },
          },
        }}
      />

      <Box
        className="no-print"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 10,
          bgcolor: "background.paper",
          p: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Button variant="contained" onClick={() => window.print()}>
          Print / Save as PDF
        </Button>
      </Box>

      <Box
        className="print-document"
        sx={{
          width: "210mm",
          minHeight: "297mm",
          mx: "auto",
          bgcolor: "white",
          color: "black",
          p: "14mm",
          fontFamily: "Arial, Helvetica, sans-serif",
          "@media print": {
            width: "210mm",
            minHeight: "297mm",
            p: "14mm",
            m: 0,
            boxShadow: "none",
          },
        }}
      >
        <Stack spacing={2.5}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 42mm",
              gap: 2,
              alignItems: "start",
            }}
          >
            <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
              <Box
                component="img"
                src="/Logo/Logo.png"
                alt="PT. Cahya Intan Medika"
                sx={{
                  width: 48,
                  height: 48,
                  objectFit: "contain",
                }}
              />

              <Box>
                <Typography sx={{ fontSize: "10pt", fontWeight: 800 }}>
                  PT. CAHYA INTAN MEDIKA
                </Typography>
              </Box>
            </Stack>

            <Stack spacing={1} sx={{ alignItems: "flex-end" }}>
              <Typography sx={{ fontSize: "8pt", fontWeight: 700 }}>
                Form/GAF/10/300825
              </Typography>

              {publicDocumentUrl ? (
                <Box
                  sx={{
                    width: "28mm",
                    height: "28mm",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: "white",
                  }}
                >
                  <QRCode value={publicDocumentUrl} size={96} />
                </Box>
              ) : null}

              {publicDocumentUrl ? (
                <Typography sx={{ fontSize: "6pt", textAlign: "right" }}>
                  Scan untuk verifikasi dokumen
                </Typography>
              ) : null}
            </Stack>
          </Box>

          <Box sx={{ textAlign: "center", mt: 1 }}>
            <Typography
              sx={{
                fontSize: "13pt",
                fontWeight: 800,
                textDecoration: "underline",
              }}
            >
              BERITA ACARA SERAH TERIMA ASET
            </Typography>
          </Box>

          <Typography
            sx={{
              fontSize: "10pt",
              lineHeight: 1.7,
              textAlign: "justify",
            }}
          >
            Pada hari ini, <strong>{getDayName(documentDate)}</strong> tanggal{" "}
            <strong>{formatDate(documentDate)}</strong> tahun{" "}
            <strong>{getYear(documentDate)}</strong>, yang bertanda tangan di
            bawah ini:
          </Typography>

          <Box sx={{ pl: 2 }}>
            <Typography sx={{ fontSize: "10pt", fontWeight: 800, mb: 1 }}>
              PIHAK PERTAMA
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "90px 1fr",
                rowGap: 0.5,
              }}
            >
              <Typography sx={{ fontSize: "10pt" }}>Nama</Typography>
              <Typography sx={{ fontSize: "10pt" }}>
                : {oldPicSignature?.signerName ?? transfer.fromPicName ?? "-"}
              </Typography>

              <Typography sx={{ fontSize: "10pt" }}>Jabatan</Typography>
              <Typography sx={{ fontSize: "10pt" }}>
                : {oldPicSignature?.signerTitle ?? "-"}
              </Typography>

              <Typography sx={{ fontSize: "10pt" }}>Divisi</Typography>
              <Typography sx={{ fontSize: "10pt" }}>
                : {transfer.fromDepartmentName ?? "-"}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ pl: 2 }}>
            <Typography sx={{ fontSize: "10pt", fontWeight: 800, mb: 1 }}>
              PIHAK KEDUA
            </Typography>

            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: "90px 1fr",
                rowGap: 0.5,
              }}
            >
              <Typography sx={{ fontSize: "10pt" }}>Nama</Typography>
              <Typography sx={{ fontSize: "10pt" }}>
                : {newPicSignature?.signerName ?? transfer.toPicName ?? "-"}
              </Typography>

              <Typography sx={{ fontSize: "10pt" }}>Jabatan</Typography>
              <Typography sx={{ fontSize: "10pt" }}>
                : {newPicSignature?.signerTitle ?? "-"}
              </Typography>

              <Typography sx={{ fontSize: "10pt" }}>Divisi</Typography>
              <Typography sx={{ fontSize: "10pt" }}>
                : {transfer.toDepartmentName ?? "-"}
              </Typography>
            </Box>
          </Box>

          <Typography
            sx={{
              fontSize: "10pt",
              lineHeight: 1.7,
              textAlign: "justify",
            }}
          >
            Dengan ini menyatakan bahwa PIHAK PERTAMA telah menyerahkan aset
            kepada PIHAK KEDUA, dan PIHAK KEDUA telah menerima aset tersebut
            dalam kondisi sesuai keterangan pada tabel berikut:
          </Typography>

          <Box
            component="table"
            sx={{
              width: "100%",
              borderCollapse: "collapse",
              fontSize: "9pt",
              "& th, & td": {
                border: "1px solid #000",
                p: "6px",
                verticalAlign: "top",
              },
              "& th": {
                textAlign: "center",
                fontWeight: 800,
              },
            }}
          >
            <thead>
              <tr>
                <th style={{ width: "10%" }}>NO</th>
                <th>JENIS BARANG</th>
                <th style={{ width: "15%" }}>JUMLAH</th>
                <th style={{ width: "30%" }}>KETERANGAN</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ textAlign: "center" }}>1</td>
                <td>
                  {transfer.assetCode} - {transfer.assetName}
                </td>
                <td style={{ textAlign: "center" }}>1 Unit</td>
                <td>
                  Transfer dari {transfer.fromBranchName ?? "-"} ke{" "}
                  {transfer.toBranchName ?? "-"}
                </td>
              </tr>
            </tbody>
          </Box>

          <Typography
            sx={{
              fontSize: "10pt",
              lineHeight: 1.7,
              textAlign: "justify",
            }}
          >
            Demikian berita acara serah terima aset ini dibuat dengan
            sebenar-benarnya untuk dapat dipergunakan sebagaimana mestinya.
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 6,
              mt: 5,
              textAlign: "center",
            }}
          >
            <Box>
              <Typography sx={{ fontSize: "10pt", fontWeight: 800 }}>
                PIHAK PERTAMA
              </Typography>

              {oldPicSignature?.signatureImageUrl ? (
                <Box
                  component="img"
                  src={oldPicSignature.signatureImageUrl}
                  alt={oldPicSignature.signerName}
                  sx={{
                    width: "70mm",
                    height: "28mm",
                    objectFit: "contain",
                    mt: 2,
                  }}
                />
              ) : (
                <Box sx={{ height: "32mm" }} />
              )}

              <Typography sx={{ fontSize: "10pt", fontWeight: 800 }}>
                {oldPicSignature?.signerName ?? transfer.fromPicName ?? "-"}
              </Typography>
            </Box>

            <Box>
              <Typography sx={{ fontSize: "10pt", fontWeight: 800 }}>
                PIHAK KEDUA
              </Typography>

              {newPicSignature?.signatureImageUrl ? (
                <Box
                  component="img"
                  src={newPicSignature.signatureImageUrl}
                  alt={newPicSignature.signerName}
                  sx={{
                    width: "70mm",
                    height: "28mm",
                    objectFit: "contain",
                    mt: 2,
                  }}
                />
              ) : (
                <Box sx={{ height: "32mm" }} />
              )}

              <Typography sx={{ fontSize: "10pt", fontWeight: 800 }}>
                {newPicSignature?.signerName ?? transfer.toPicName ?? "-"}
              </Typography>
            </Box>
          </Box>

          <Typography sx={{ fontSize: "7pt", color: "#444", mt: 3 }}>
            Nomor Transfer: {transfer.transferNumber}
          </Typography>
        </Stack>
      </Box>
    </>
  );
}