import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlinedIcon from "@mui/icons-material/ErrorOutlined";
import LoginIcon from "@mui/icons-material/Login";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { formatAssetCondition, formatAssetStatus } from "@/features/assets/utils/asset-labels";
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

function isEmptyValue(value: ReactNode) {
  return value === null || value === undefined || value === "";
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>

      <Box
        sx={{
          typography: "body1",
          fontWeight: 700,
          minHeight: 24,
          display: "flex",
          alignItems: "center",
        }}
      >
        {isEmptyValue(value) ? "-" : value}
      </Box>
    </Stack>
  );
}

function LinkButton({
  href,
  children,
  variant = "contained",
  startIcon,
}: {
  href: string;
  children: ReactNode;
  variant?: "text" | "outlined" | "contained";
  startIcon?: ReactNode;
}) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-flex",
        textDecoration: "none",
      }}
    >
      <Button component="span" variant={variant} startIcon={startIcon}>
        {children}
      </Button>
    </Link>
  );
}

export default async function PublicAssetPage({ params }: PublicAssetPageProps) {
  const { token } = await params;

  const result = await getPublicAssetByQrToken(decodeURIComponent(token));

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 3, md: 6 } }}>
      <Stack spacing={2}>
        <Box sx={{ textAlign: "center" }}>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 900,
            }}
          >
            GACA
          </Typography>

          <Typography color="text.secondary">Asset Verification</Typography>
        </Box>

        {!result.success ? (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack
                spacing={2}
                sx={{
                  alignItems: "center",
                  textAlign: "center",
                }}
              >
                <ErrorOutlinedIcon color="error" sx={{ fontSize: 64 }} />

                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 800,
                  }}
                >
                  QR Asset Tidak Valid
                </Typography>

                <Alert severity="error" sx={{ width: "100%" }}>
                  {result.message}
                </Alert>

                <LinkButton href="/login">Login Internal</LinkButton>
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2.5}>
                <Stack
                  spacing={1}
                  sx={{
                    textAlign: "center",
                    alignItems: "center",
                  }}
                >
                  <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 64 }} />

                  <Typography
                    variant="h5"
                    sx={{
                      fontWeight: 900,
                    }}
                  >
                    Asset Terverifikasi
                  </Typography>

                  <Chip color="success" label="QR VALID" />
                </Stack>

                <Divider />

                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "1fr",
                    gap: 2,
                  }}
                >
                  <InfoRow label="Kode Asset" value={result.data.assetCode} />
                  <InfoRow label="Nama Asset" value={result.data.assetName} />
                  <InfoRow
                    label="Kategori"
                    value={`${result.data.categoryCode} - ${result.data.categoryName}`}
                  />
                  <InfoRow
                    label="Type"
                    value={`${result.data.typeCode} - ${result.data.typeName}`}
                  />
                  <InfoRow
                    label="Cabang"
                    value={`${result.data.branchCode} - ${result.data.branchName}`}
                  />
                  <InfoRow
                    label="Department"
                    value={
                      result.data.departmentCode
                        ? `${result.data.departmentCode} - ${result.data.departmentName}`
                        : "-"
                    }
                  />
                  <InfoRow
                    label="Status"
                    value={formatAssetStatus(result.data.status)}
                  />
                  <InfoRow
                    label="Kondisi"
                    value={formatAssetCondition(result.data.condition)}
                  />
                </Box>

                <Alert severity="info">
                  Halaman ini hanya menampilkan informasi asset terbatas untuk
                  verifikasi QR. Detail internal hanya tersedia untuk user yang
                  memiliki akses.
                </Alert>

                {result.data.canViewInternalDetail ? (
                  <LinkButton href={`/assets/${result.data.assetId}`}>
                    Buka Detail Internal
                  </LinkButton>
                ) : (
                  <LinkButton
                    href="/login"
                    variant="outlined"
                    startIcon={<LoginIcon />}
                  >
                    Login untuk Detail Internal
                  </LinkButton>
                )}
              </Stack>
            </CardContent>
          </Card>
        )}
      </Stack>
    </Container>
  );
}