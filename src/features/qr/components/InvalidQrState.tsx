import Link from "next/link";

import ErrorOutlinedIcon from "@mui/icons-material/ErrorOutlined";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

type InvalidQrStateProps = {
  message?: string;
};

export function InvalidQrState({
  message = "QR Code tidak valid atau tidak terdaftar.",
}: InvalidQrStateProps) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <CardContent>
        <Stack
          spacing={2}
          sx={{
            alignItems: "flex-start",
          }}
        >
          <ErrorOutlinedIcon color="error" sx={{ fontSize: 52 }} />

          <Stack spacing={0.5}>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
              }}
            >
              QR Code tidak valid
            </Typography>

            <Typography color="text.secondary">
              Sistem tidak dapat menemukan asset dari QR Code yang discan.
            </Typography>
          </Stack>

          <Alert severity="error">{message}</Alert>

          <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
            <Button
              component={Link}
              href="/qr/scan"
              variant="contained"
              startIcon={<QrCodeScannerIcon />}
            >
              Scan Ulang
            </Button>

            <Button component={Link} href="/assets" variant="outlined">
              Kembali ke Asset
            </Button>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}