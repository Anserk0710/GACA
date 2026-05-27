"use client";

import Link from "next/link";

import AddBoxOutlinedIcon from "@mui/icons-material/AddBoxOutlined";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import AutorenewOutlinedIcon from "@mui/icons-material/AutorenewOutlined";
import CheckCircleOutlineOutlinedIcon from "@mui/icons-material/CheckCircleOutlineOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PendingActionsOutlinedIcon from "@mui/icons-material/PendingActionsOutlined";
import QrCodeScannerOutlinedIcon from "@mui/icons-material/QrCodeScannerOutlined";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import SwapHorizOutlinedIcon from "@mui/icons-material/SwapHorizOutlined";
import TaskAltOutlinedIcon from "@mui/icons-material/TaskAltOutlined";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardActionArea from "@mui/material/CardActionArea";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { BarChart, PieChart } from "@mui/x-charts";

import { TransferStatusChip } from "@/features/transfers/components/TransferChips";
import type { DashboardData } from "@/features/dashboard/actions";

type DashboardClientProps = {
  data: DashboardData;
  quickActionPermissions: {
    canCreateAsset: boolean;
    canCreateTransfer: boolean;
    canViewReports: boolean;
  };
};

const assetChartColors = [
  "#0F3D5E",
  "#00A6A6",
  "#ED6C02",
  "#D32F2F",
  "#0288D1",
  "#2E7D32",
  "#6B7280",
  "#7C3AED",
  "#111827",
];

function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function SummaryCard({
  title,
  value,
  helper,
  icon,
  tone = "primary",
}: {
  title: string;
  value: number;
  helper: string;
  icon: React.ReactNode;
  tone?: "primary" | "secondary" | "warning" | "error";
}) {
  const toneSx = {
    primary: {
      bgcolor: "primary.light",
      color: "primary.main",
    },
    secondary: {
      bgcolor: "rgba(0, 166, 166, 0.12)",
      color: "secondary.main",
    },
    warning: {
      bgcolor: "rgba(237, 108, 2, 0.12)",
      color: "warning.main",
    },
    error: {
      bgcolor: "rgba(211, 47, 47, 0.10)",
      color: "error.main",
    },
  }[tone];

  return (
    <Card variant="outlined" sx={{ height: "100%" }}>
      <CardContent>
        <Stack
          direction="row"
          spacing={2}
          sx={{
            alignItems: "flex-start",
            justifyContent: "space-between",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary">
              {title}
            </Typography>
            <Typography
              variant="h4"
              sx={{
                mt: 1,
                fontWeight: 800,
                lineHeight: 1.1,
                wordBreak: "break-word",
              }}
            >
              {formatNumber(value)}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.75 }}
            >
              {helper}
            </Typography>
          </Box>

          <Box
            sx={{
              ...toneSx,
              width: 48,
              height: 48,
              borderRadius: 3,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function QueueCard({
  title,
  value,
  helper,
  icon,
}: {
  title: string;
  value: number;
  helper: string;
  icon: React.ReactNode;
}) {
  return (
    <Card variant="outlined" sx={{ height: "100%" }}>
      <CardContent>
        <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: 2,
              display: "grid",
              placeItems: "center",
              bgcolor: "primary.light",
              color: "primary.main",
              flexShrink: 0,
            }}
          >
            {icon}
          </Box>

          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 800 }} noWrap>
              {title}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {helper}
            </Typography>
          </Box>

          <Typography
            variant="h5"
            sx={{
              fontWeight: 900,
              color: "primary.main",
              flexShrink: 0,
            }}
          >
            {formatNumber(value)}
          </Typography>
        </Stack>
      </CardContent>
    </Card>
  );
}

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card variant="outlined" sx={{ height: "100%" }}>
      <CardContent>
        <Stack spacing={2}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>
              {title}
            </Typography>
            {description ? (
              <Typography variant="body2" color="text.secondary">
                {description}
              </Typography>
            ) : null}
          </Box>

          <Divider />

          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}

function PublicDocumentChip({ status }: { status: "ACTIVE" | "REVOKED" }) {
  return (
    <Chip
      size="small"
      label={status === "ACTIVE" ? "Aktif" : "Revoked"}
      color={status === "ACTIVE" ? "success" : "error"}
      variant={status === "ACTIVE" ? "filled" : "outlined"}
    />
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <Alert severity="info" variant="outlined">
      {message}
    </Alert>
  );
}

export function DashboardClient({
  data,
  quickActionPermissions,
}: DashboardClientProps) {
  const assetPieData = data.charts.assetByStatus.map((item, index) => ({
    id: item.key,
    value: item.value,
    label: item.label,
    color: assetChartColors[index % assetChartColors.length],
  }));

  const transferLabels = data.charts.transferByStatus.map((item) => item.label);
  const transferValues = data.charts.transferByStatus.map((item) => item.value);

  return (
    <Stack spacing={3}>
      <Card
        variant="outlined"
        sx={{
          borderRadius: 3,
          background:
            "linear-gradient(135deg, rgba(15,61,94,0.08), rgba(0,166,166,0.08))",
        }}
      >
        <CardContent>
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={2}
            sx={{
              alignItems: { xs: "stretch", md: "center" },
              justifyContent: "space-between",
            }}
          >
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                GA Operations Dashboard
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Pantau kondisi asset, queue transfer, dan dokumen public BA
                dalam satu halaman.
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1}
              sx={{
                width: { xs: "100%", md: "auto" },
              }}
            >
              {quickActionPermissions.canCreateAsset ? (
                <Button
                  component={Link}
                  href="/assets/create"
                  variant="outlined"
                  startIcon={<AddBoxOutlinedIcon />}
                  fullWidth
                  sx={{ whiteSpace: "nowrap" }}
                >
                  Tambah Asset
                </Button>
              ) : null}

              {quickActionPermissions.canCreateTransfer ? (
                <Button
                  component={Link}
                  href="/transfers/create"
                  variant="contained"
                  startIcon={<SwapHorizOutlinedIcon />}
                  fullWidth
                  sx={{ whiteSpace: "nowrap" }}
                >
                  Request Transfer
                </Button>
              ) : null}

              <Button
                component={Link}
                href="/qr/scan"
                variant="outlined"
                startIcon={<QrCodeScannerOutlinedIcon />}
                fullWidth
                sx={{ whiteSpace: "nowrap" }}
              >
                Scan QR
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            title="Total Asset"
            value={data.summary.totalAssets}
            helper="Seluruh asset terdaftar"
            icon={<Inventory2OutlinedIcon />}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            title="Asset In Use"
            value={data.summary.inUseAssets}
            helper="Asset sedang digunakan"
            icon={<TaskAltOutlinedIcon />}
            tone="secondary"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            title="Asset In Transfer"
            value={data.summary.inTransferAssets}
            helper="Sedang proses serah terima"
            icon={<AutorenewOutlinedIcon />}
            tone="warning"
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <SummaryCard
            title="Transfer Aktif"
            value={data.summary.activeTransfers}
            helper="Belum completed/cancelled"
            icon={<PendingActionsOutlinedIcon />}
          />
        </Grid>
      </Grid>

      <SectionCard
        title="Butuh Tindakan"
        description="Queue operasional yang perlu diproses oleh GA dan PIC terkait."
      >
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <QueueCard
              title="Pending Review"
              value={data.transferQueue.pendingReview}
              helper="REQUESTED / REVIEW"
              icon={<FactCheckOutlinedIcon fontSize="small" />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <QueueCard
              title="Waiting Release"
              value={data.transferQueue.waitingRelease}
              helper="Menunggu PIC lama"
              icon={<DescriptionOutlinedIcon fontSize="small" />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <QueueCard
              title="Waiting Receive"
              value={data.transferQueue.waitingReceive}
              helper="Menunggu PIC baru"
              icon={<CheckCircleOutlineOutlinedIcon fontSize="small" />}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
            <QueueCard
              title="Ready Complete"
              value={data.transferQueue.readyComplete}
              helper="Siap diselesaikan"
              icon={<AssignmentTurnedInOutlinedIcon fontSize="small" />}
            />
          </Grid>
        </Grid>
      </SectionCard>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            title="Asset by Status"
            description="Distribusi status asset saat ini."
          >
            {assetPieData.length > 0 ? (
              <Box
                sx={{
                  width: "100%",
                  overflowX: "auto",
                }}
              >
                <Box
                  sx={{
                    minWidth: { xs: 320, sm: "auto" },
                    height: { xs: 280, sm: 320 },
                  }}
                >
                  <PieChart
                    series={[
                      {
                        data: assetPieData,
                        innerRadius: 58,
                        outerRadius: 100,
                        paddingAngle: 3,
                        cornerRadius: 4,
                      },
                    ]}
                    height={300}
                    colors={assetPieData.map((item) => item.color)}
                    slotProps={{
                      legend: {
                        direction: "horizontal",
                        position: {
                          vertical: "bottom",
                          horizontal: "center",
                        },
                      },
                    }}
                  />
                </Box>
              </Box>
            ) : (
              <EmptyState message="Belum ada data asset untuk chart." />
            )}
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            title="Transfer by Status"
            description="Monitoring lifecycle transfer asset."
          >
            {data.charts.transferByStatus.length > 0 ? (
              <Box sx={{ width: "100%", overflowX: "auto" }}>
                <Box
                  sx={{
                    minWidth: { xs: 520, sm: "auto" },
                    height: { xs: 280, sm: 320 },
                  }}
                >
                  <BarChart
                    height={300}
                    xAxis={[
                      {
                        scaleType: "band",
                        data: transferLabels,
                        tickLabelStyle: {
                          fontSize: 11,
                        },
                      },
                    ]}
                    yAxis={[
                      {
                        tickLabelStyle: {
                          fontSize: 11,
                        },
                      },
                    ]}
                    series={[
                      {
                        data: transferValues,
                        label: "Transfer",
                        color: "#0F3D5E",
                      },
                    ]}
                    grid={{
                      horizontal: true,
                    }}
                    margin={{
                      top: 20,
                      right: 20,
                      bottom: 60,
                      left: 40,
                    }}
                  />
                </Box>
              </Box>
            ) : (
              <EmptyState message="Belum ada data transfer untuk chart." />
            )}
          </SectionCard>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, xl: 7 }}>
          <SectionCard
            title="Transfer Terbaru"
            description="Aktivitas transfer asset paling baru."
          >
            {data.recentTransfers.length > 0 ? (
              <Stack spacing={1.5}>
                {data.recentTransfers.map((transfer) => (
                  <Card key={transfer.id} variant="outlined">
                    <CardContent>
                      <Stack
                        direction={{ xs: "column", md: "row" }}
                        spacing={1.5}
                        sx={{
                          alignItems: { xs: "stretch", md: "center" },
                          justifyContent: "space-between",
                        }}
                      >
                        <Box sx={{ minWidth: 0 }}>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                              alignItems: "center",
                              flexWrap: "wrap",
                              rowGap: 1,
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: 900 }}
                            >
                              {transfer.transferNumber}
                            </Typography>
                            <TransferStatusChip status={transfer.status} />
                          </Stack>

                          <Typography
                            variant="body2"
                            sx={{
                              mt: 0.75,
                              fontWeight: 800,
                              color: "primary.main",
                              wordBreak: "break-word",
                            }}
                          >
                            {transfer.assetCode}
                          </Typography>

                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ wordBreak: "break-word" }}
                          >
                            {transfer.assetName} • {transfer.requestedByName} •{" "}
                            {formatDate(transfer.requestedAt)}
                          </Typography>
                        </Box>

                        <Button
                          component={Link}
                          href={`/transfers/${transfer.id}`}
                          variant="outlined"
                          endIcon={<OpenInNewIcon />}
                          fullWidth={false}
                          sx={{
                            alignSelf: { xs: "stretch", md: "center" },
                          }}
                        >
                          Detail
                        </Button>
                      </Stack>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            ) : (
              <EmptyState message="Belum ada transfer terbaru." />
            )}
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, xl: 5 }}>
          <SectionCard
            title="Public BA Verification"
            description="Monitoring dokumen public serah-terima."
          >
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    bgcolor: "rgba(46, 125, 50, 0.10)",
                    color: "success.dark",
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Public BA Aktif
                  </Typography>
                  <Typography variant="h4" sx={{ mt: 1, fontWeight: 900 }}>
                    {formatNumber(data.publicDocumentSummary.active)}
                  </Typography>
                </Box>
              </Grid>

              <Grid size={{ xs: 6 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    bgcolor: "rgba(211, 47, 47, 0.10)",
                    color: "error.dark",
                  }}
                >
                  <Typography variant="body2" sx={{ fontWeight: 700 }}>
                    Revoked
                  </Typography>
                  <Typography variant="h4" sx={{ mt: 1, fontWeight: 900 }}>
                    {formatNumber(data.publicDocumentSummary.revoked)}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            {data.recentPublicDocuments.length > 0 ? (
              <Stack spacing={1.5}>
                {data.recentPublicDocuments.map((document) => (
                  <Card key={document.id} variant="outlined">
                    <CardActionArea
                      component={Link}
                      href={`/transfers/${document.transferId}`}
                    >
                      <CardContent>
                        <Stack
                          direction="row"
                          spacing={1.5}
                          sx={{ alignItems: "center" }}
                        >
                          <Box
                            sx={{
                              width: 40,
                              height: 40,
                              borderRadius: 2,
                              display: "grid",
                              placeItems: "center",
                              bgcolor: "primary.light",
                              color: "primary.main",
                              flexShrink: 0,
                            }}
                          >
                            <QrCodeScannerOutlinedIcon fontSize="small" />
                          </Box>

                          <Box sx={{ minWidth: 0, flex: 1 }}>
                            <Typography
                              variant="body2"
                              sx={{ fontWeight: 900 }}
                              noWrap
                            >
                              {document.transferNumber}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              noWrap
                              component="div"
                            >
                              {document.assetCode} •{" "}
                              {formatDate(document.createdAt)}
                            </Typography>
                          </Box>

                          <PublicDocumentChip status={document.status} />
                        </Stack>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Stack>
            ) : (
              <EmptyState message="Belum ada dokumen public BA." />
            )}
          </SectionCard>
        </Grid>
      </Grid>

      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            title="Asset Warning"
            description="Ringkasan asset yang perlu perhatian GA."
          >
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <SummaryCard
                  title="Broken"
                  value={data.assetWarning.broken}
                  helper="Asset rusak"
                  icon={<ReportProblemOutlinedIcon />}
                  tone="error"
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <SummaryCard
                  title="Lost"
                  value={data.assetWarning.lost}
                  helper="Asset hilang"
                  icon={<ReportProblemOutlinedIcon />}
                  tone="error"
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 4 }}>
                <SummaryCard
                  title="Maintenance"
                  value={data.assetWarning.maintenance}
                  helper="Dalam perbaikan"
                  icon={<LocalShippingOutlinedIcon />}
                  tone="warning"
                />
              </Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <SectionCard
            title="Quick Actions"
            description="Akses cepat ke flow utama Phase 6.5."
          >
            <Grid container spacing={1.5}>
              {quickActionPermissions.canCreateAsset ? (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    component={Link}
                    href="/assets/create"
                    variant="outlined"
                    fullWidth
                    startIcon={<AddBoxOutlinedIcon />}
                    sx={{
                      justifyContent: "flex-start",
                      py: 1.5,
                    }}
                  >
                    Tambah Asset
                  </Button>
                </Grid>
              ) : null}

              {quickActionPermissions.canCreateTransfer ? (
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Button
                    component={Link}
                    href="/transfers/create"
                    variant="outlined"
                    fullWidth
                    startIcon={<SwapHorizOutlinedIcon />}
                    sx={{
                      justifyContent: "flex-start",
                      py: 1.5,
                    }}
                  >
                    Request Transfer
                  </Button>
                </Grid>
              ) : null}

              <Grid size={{ xs: 12, sm: 6 }}>
                <Button
                  component={Link}
                  href="/qr/scan"
                  variant="outlined"
                  fullWidth
                  startIcon={<QrCodeScannerOutlinedIcon />}
                  sx={{
                    justifyContent: "flex-start",
                    py: 1.5,
                  }}
                >
                  Scan QR
                </Button>
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Button
                  component={Link}
                  href={
                    quickActionPermissions.canViewReports
                      ? "/reports/assets"
                      : "/assets"
                  }
                  variant="outlined"
                  fullWidth
                  startIcon={<DescriptionOutlinedIcon />}
                  sx={{
                    justifyContent: "flex-start",
                    py: 1.5,
                  }}
                >
                  {quickActionPermissions.canViewReports
                    ? "Report Asset"
                    : "Lihat Asset"}
                </Button>
              </Grid>
            </Grid>
          </SectionCard>
        </Grid>
      </Grid>
    </Stack>
  );
}