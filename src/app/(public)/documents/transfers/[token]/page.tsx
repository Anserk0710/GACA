import type { Metadata } from "next";

import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlinedIcon from "@mui/icons-material/ErrorOutlined";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { getPublicTransferDocumentByToken } from "@/features/transfers/actions";

export const metadata: Metadata = {
  title: "GACA Transfer Document Verification",
  robots: {
    index: false,
    follow: false,
  },
};

type PublicTransferDocumentPageProps = {
  params: Promise<{
    token: string;
  }>;
};

function formatDateTime(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(value));
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 1 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        : {value || "-"}
      </Typography>
    </Box>
  );
}

export default async function PublicTransferDocumentPage({
  params,
}: PublicTransferDocumentPageProps) {
  const { token } = await params;

  const result = await getPublicTransferDocumentByToken(
    decodeURIComponent(token),
  );

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 6 } }}>
      <Stack spacing={2}>
        <Box sx={{ textAlign: "center" }}>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>
            GACA
          </Typography>
          <Typography color="text.secondary">
            Transfer Document Verification
          </Typography>
        </Box>

        {!result.success ? (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2} sx={{alignItems:"center", textAlign:"center"}}>
                <ErrorOutlinedIcon color="error" sx={{ fontSize: 64 }} />

                <Typography variant="h5" sx={{ fontWeight: 800 }}>
                  Dokumen Tidak Valid
                </Typography>

                <Alert severity="error" sx={{ width: "100%" }}>
                  {result.message}
                </Alert>
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Card
            variant="outlined"
            sx={{
              borderRadius: 3,
              position: "relative",
              overflow: "hidden",
            }}
          >
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transform: "rotate(-25deg)",
                opacity: 0.08,
                pointerEvents: "none",
              }}
            >
              <Typography
                sx={{
                  fontSize: { xs: 64, md: 120 },
                  fontWeight: 900,
                  color: "success.main",
                  letterSpacing: 8,
                }}
              >
                SUCCESS
              </Typography>
            </Box>

            <CardContent sx={{ position: "relative" }}>
              <Stack spacing={2.5}>
                <Stack spacing={1} sx={{ textAlign:"center", alignItems:"center" }}>
                  <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 64 }} />

                  <Typography variant="h5" sx={{ fontWeight: 900 }}>
                    Dokumen Terverifikasi
                  </Typography>

                  <Chip color="success" label="SUCCESS" />
                </Stack>

                <Divider />

                <Box sx={{ textAlign: "center" }}>
                  <Typography variant="h6" sx={{ fontWeight: 900 }}>
                    BERITA ACARA SERAH TERIMA ASET
                  </Typography>
                  <Typography color="text.secondary">
                    {result.data.transferNumber}
                  </Typography>
                </Box>

                <Stack spacing={1}>
                  <InfoRow label="Kode Asset" value={result.data.assetCode} />
                  <InfoRow label="Nama Asset" value={result.data.assetName} />
                  <InfoRow label="Status Dokumen" value={result.data.status} />
                  <InfoRow
                    label="Cabang Asal"
                    value={result.data.fromBranchName}
                  />
                  <InfoRow
                    label="Department Asal"
                    value={result.data.fromDepartmentName}
                  />
                  <InfoRow
                    label="Cabang Tujuan"
                    value={result.data.toBranchName}
                  />
                  <InfoRow
                    label="Department Tujuan"
                    value={result.data.toDepartmentName}
                  />
                  <InfoRow
                    label="Tanggal Request"
                    value={formatDateTime(result.data.requestedAt)}
                  />
                  <InfoRow
                    label="Tanggal Release"
                    value={formatDateTime(result.data.releasedAt)}
                  />
                  <InfoRow
                    label="Tanggal Receive"
                    value={formatDateTime(result.data.receivedAt)}
                  />
                  <InfoRow
                    label="Tanggal Completed"
                    value={formatDateTime(result.data.completedAt)}
                  />
                </Stack>

                <Divider />

                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 1 }}>
                    Penanda Tangan
                  </Typography>

                  {result.data.signatures.length === 0 ? (
                    <Alert severity="info">
                      Data penanda tangan tidak tersedia.
                    </Alert>
                  ) : (
                    <Stack spacing={1}>
                      {result.data.signatures.map((signature) => (
                        <Card key={`${signature.signatureRole}-${signature.signerName}`} variant="outlined">
                          <CardContent>
                            <Stack spacing={0.5}>
                              <Typography sx={{ fontWeight: 800 }}>
                                {signature.signatureRole}
                              </Typography>
                              <Typography>
                                {signature.signerName}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {signature.signerTitle ?? "-"} •{" "}
                                {formatDateTime(signature.signedAt)}
                              </Typography>
                            </Stack>
                          </CardContent>
                        </Card>
                      ))}
                    </Stack>
                  )}
                </Box>

                <Alert severity="info">
                  Halaman ini adalah verifikasi public. Tanda tangan asli tidak
                  ditampilkan pada halaman public dan hanya tersedia pada dokumen
                  internal yang dilindungi akses.
                </Alert>
              </Stack>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Container>
  );
}