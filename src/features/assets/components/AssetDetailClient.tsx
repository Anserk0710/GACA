"use client";

import { type FormEvent, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AssetQrPanel } from "@/features/qr/components/AssetQrPanel";

import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import StarIcon from "@mui/icons-material/Star";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Link from "@mui/material/Link";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Tab from "@mui/material/Tab";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import {
  deleteAssetDocument,
  deleteAssetPhoto,
  setPrimaryAssetPhoto,
  uploadAssetDocument,
  uploadAssetPhoto,
  type AssetDetail,
} from "@/features/assets/actions";
import {
  assetDocumentTypeOptions,
} from "@/features/assets/schemas";
import { AssetConditionChip, AssetStatusChip } from "@/features/assets/components/AssetChips";

type AssetDetailClientProps = {
  asset: AssetDetail;
  canManage: boolean;
};

function formatDate(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function formatDateTime(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatCurrency(value: string | null, currency: string) {
  if (!value) return "-";

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency,
  }).format(Number(value));
}

function formatBytes(value: number | null) {
  if (!value) return "-";

  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;

  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function isEmptyInfoValue(value: React.ReactNode) {
  return value === null || value === undefined || value === "";
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>

      <Box
        sx={{
          typography: "body2",
          fontWeight: 600,
          minHeight: 24,
          display: "flex",
          alignItems: "center",
        }}
      >
        {isEmptyInfoValue(value) ? "-" : value}
      </Box>
    </Stack>
  );
}

function InfoCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card variant="outlined" sx={{ borderRadius: 3 }}>
      <CardContent>
        <Stack spacing={2}>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          <Divider />
          {children}
        </Stack>
      </CardContent>
    </Card>
  );
}

function InfoGrid({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

function TabPanel({
  value,
  index,
  children,
}: {
  value: number;
  index: number;
  children: React.ReactNode;
}) {
  if (value !== index) return null;

  return <Box sx={{ pt: 2 }}>{children}</Box>;
}

export function AssetDetailClient({ asset, canManage }: AssetDetailClientProps) {
  const router = useRouter();

  const [tab, setTab] = useState(0);
  const [isPending, startTransition] = useTransition();

  const [photoToDelete, setPhotoToDelete] = useState<string | null>(null);
  const [documentToDelete, setDocumentToDelete] = useState<string | null>(null);

  const [snackbar, setSnackbar] = useState<{
    open: boolean;
    severity: "success" | "error";
    message: string;
  }>({
    open: false,
    severity: "success",
    message: "",
  });

  function showMessage(severity: "success" | "error", message: string) {
    setSnackbar({ open: true, severity, message });
  }

  function runAction(callback: () => Promise<{ success: boolean; message: string }>) {
    startTransition(() => {
      void (async () => {
        const result = await callback();

        if (!result.success) {
          showMessage("error", result.message);
          return;
        }

        showMessage("success", result.message);
        router.refresh();
      })();
    });
  }

  function handlePhotoUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;

    runAction(async () => {
      const result = await uploadAssetPhoto(asset.id, formData);

      if (result.success) {
        form.reset();
      }

      return result;
    });
  }

  function handleDocumentUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;

    runAction(async () => {
      const result = await uploadAssetDocument(asset.id, formData);

      if (result.success) {
        form.reset();
      }

      return result;
    });
  }

  return (
    <Stack spacing={2}>
      <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          sx = {{
          alignItems: { xs: "stretch", md: "center" },
          justifyContent: "space-between"
        }}
        >
          <Stack spacing={1}>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              {asset.assetCode}
            </Typography>
            <Typography color="text.secondary">{asset.name}</Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              <AssetStatusChip status={asset.status} />
              <AssetConditionChip condition={asset.condition} />
              <Chip size="small" label={`${asset.categoryCode} / ${asset.typeCode}`} />
            </Stack>
          </Stack>

          {canManage ? (
            <Button
              variant="contained"
              startIcon={<EditOutlinedIcon />}
              onClick={() => router.push(`/assets/${asset.id}/edit`)}
            >
              Edit Asset
            </Button>
          ) : null}
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ borderRadius: 3 }}>
        <Tabs
          value={tab}
          onChange={(_, value) => setTab(value)}
          variant="scrollable"
          scrollButtons="auto"
          sx={{ px: 2, borderBottom: 1, borderColor: "divider" }}
        >
          <Tab label="Overview" />
          <Tab label="Pembelian" />
          <Tab label="Foto" />
          <Tab label="Dokumen" />
          <Tab label="Histori" />
          <Tab label="QR" />
        </Tabs>

        <Box sx={{ p: 2 }}>
          <TabPanel value={tab} index={0}>
            <Stack spacing={2}>
              <InfoCard title="Informasi Asset">
                <InfoGrid>
                  <InfoRow label="Nama Asset" value={asset.name} />
                  <InfoRow label="Kode Asset" value={asset.assetCode} />
                  <InfoRow label="Brand" value={asset.brand} />
                  <InfoRow label="Model" value={asset.model} />
                  <InfoRow label="Serial Number" value={asset.serialNumber} />
                  <InfoRow
                    label="Kategori / Type"
                    value={`${asset.categoryCode} - ${asset.categoryName} / ${asset.typeCode} - ${asset.typeName}`}
                  />
                  <InfoRow
                    label="Status"
                    value={<AssetStatusChip status={asset.status} />}
                  />
                  <InfoRow
                    label="Kondisi"
                    value={<AssetConditionChip condition={asset.condition} />}
                  />
                </InfoGrid>

                <InfoRow label="Deskripsi" value={asset.description} />
              </InfoCard>

              <InfoCard title="Lokasi dan PIC Saat Ini">
                <InfoGrid>
                  <InfoRow
                    label="Cabang"
                    value={`${asset.currentBranchCode} - ${asset.currentBranchName}`}
                  />
                  <InfoRow
                    label="Department"
                    value={
                      asset.currentDepartmentCode
                        ? `${asset.currentDepartmentCode} - ${asset.currentDepartmentName}`
                        : "-"
                    }
                  />
                  <InfoRow
                    label="Lokasi"
                    value={
                      asset.currentLocationCode
                        ? `${asset.currentLocationCode} - ${asset.currentLocationName}`
                        : "-"
                    }
                  />
                  <InfoRow
                    label="PIC"
                    value={
                      asset.currentPicEmployeeNumber
                        ? `${asset.currentPicEmployeeNumber} - ${asset.currentPicName}`
                        : asset.currentPicName
                    }
                  />
                  <InfoRow label="Dibuat" value={formatDateTime(asset.createdAt)} />
                  <InfoRow
                    label="Terakhir Update"
                    value={formatDateTime(asset.updatedAt)}
                  />
                </InfoGrid>
              </InfoCard>
            </Stack>
          </TabPanel>

          <TabPanel value={tab} index={1}>
            <InfoCard title="Detail Pembelian">
              {asset.purchase ? (
                <InfoGrid>
                  <InfoRow
                    label="Tanggal Pembelian"
                    value={formatDate(asset.purchase.purchaseDate)}
                  />
                  <InfoRow
                    label="Supplier/Vendor"
                    value={asset.purchase.supplierName}
                  />
                  <InfoRow
                    label="Nomor Invoice"
                    value={asset.purchase.invoiceNumber}
                  />
                  <InfoRow
                    label="Harga Pembelian"
                    value={formatCurrency(
                      asset.purchase.purchasePrice,
                      asset.purchase.currency,
                    )}
                  />
                  <InfoRow
                    label="Mulai Garansi"
                    value={formatDate(asset.purchase.warrantyStartDate)}
                  />
                  <InfoRow
                    label="Akhir Garansi"
                    value={formatDate(asset.purchase.warrantyEndDate)}
                  />
                  <InfoRow label="Catatan" value={asset.purchase.notes} />
                </InfoGrid>
              ) : (
                <Alert severity="info">Data pembelian belum tersedia.</Alert>
              )}
            </InfoCard>
          </TabPanel>

          <TabPanel value={tab} index={2}>
            <Stack spacing={2}>
              {canManage ? (
                <Card variant="outlined" sx={{ borderRadius: 3 }}>
                  <CardContent>
                    <Box component="form" onSubmit={handlePhotoUpload}>
                      <Stack spacing={2}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          Upload Foto Asset
                        </Typography>

                        <TextField
                          name="file"
                          type="file"
                          required
                          slotProps={{
                            inputLabel: { shrink: true },
                            htmlInput: {
                              accept: "image/jpeg,image/png,image/webp",
                            },
                          }}
                        />

                        <FormControlLabel
                          control={<Checkbox name="isPrimary" />}
                          label="Jadikan foto utama"
                        />

                        <Box>
                          <Button
                            type="submit"
                            variant="contained"
                            disabled={isPending}
                          >
                            Upload Foto
                          </Button>
                        </Box>
                      </Stack>
                    </Box>
                  </CardContent>
                </Card>
              ) : null}

              {asset.photos.length === 0 ? (
                <Alert severity="info">Foto asset belum tersedia.</Alert>
              ) : (
                <Box
                  sx={{
                    display: "grid",
                    gap: 2,
                    gridTemplateColumns: {
                      xs: "1fr",
                      sm: "repeat(2, minmax(0, 1fr))",
                      md: "repeat(3, minmax(0, 1fr))",
                    },
                  }}
                >
                  {asset.photos.map((photo) => (
                    <Card key={photo.id} variant="outlined" sx={{ borderRadius: 3 }}>
                      {photo.publicUrl ? (
                        <CardMedia
                          component="img"
                          image={photo.publicUrl}
                          alt={photo.fileName}
                          sx={{
                            height: 180,
                            objectFit: "cover",
                            bgcolor: "background.default",
                          }}
                        />
                      ) : null}

                      <CardContent>
                        <Stack spacing={1}>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                              alignItems: "center",
                              justifyContent: "space-between"
                            }}
                          >
                            <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
                              {photo.fileName}
                            </Typography>

                            {photo.isPrimary ? (
                              <Chip
                                size="small"
                                color="primary"
                                icon={<StarIcon />}
                                label="Utama"
                              />
                            ) : null}
                          </Stack>

                          <Typography variant="caption" color="text.secondary">
                            {formatBytes(photo.sizeBytes)} • Upload:{" "}
                            {formatDateTime(photo.createdAt)}
                          </Typography>

                          {canManage ? (
                            <Stack direction="row" spacing={1}>
                              <Button
                                size="small"
                                variant="outlined"
                                disabled={photo.isPrimary || isPending}
                                onClick={() =>
                                  runAction(() =>
                                    setPrimaryAssetPhoto(asset.id, photo.id),
                                  )
                                }
                              >
                                Jadikan Utama
                              </Button>

                              <Button
                                size="small"
                                color="error"
                                variant="outlined"
                                startIcon={<DeleteOutlinedIcon />}
                                disabled={isPending}
                                onClick={() => setPhotoToDelete(photo.id)}
                              >
                                Hapus
                              </Button>
                            </Stack>
                          ) : null}
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </Stack>
          </TabPanel>

          <TabPanel value={tab} index={3}>
            <Stack spacing={2}>
              {canManage ? (
                <Card variant="outlined" sx={{ borderRadius: 3 }}>
                  <CardContent>
                    <Box component="form" onSubmit={handleDocumentUpload}>
                      <Stack spacing={2}>
                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                          Upload Dokumen Asset
                        </Typography>

                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: {
                              xs: "1fr",
                              md: "repeat(2, minmax(0, 1fr))",
                            },
                            gap: 2,
                          }}
                        >
                          <TextField name="title" label="Judul Dokumen" required />
                          <TextField
                            name="documentType"
                            label="Tipe Dokumen"
                            select
                            defaultValue="ASSET_DOCUMENT"
                          >
                            {assetDocumentTypeOptions.map((option) => (
                              <MenuItem key={option.value} value={option.value}>
                                {option.label}
                              </MenuItem>
                            ))}
                          </TextField>
                        </Box>

                        <TextField
                          name="file"
                          type="file"
                          required
                          slotProps={{
                            inputLabel: { shrink: true },
                            htmlInput: {
                              accept: "application/pdf,image/jpeg,image/png",
                            },
                          }}
                        />

                        <TextField
                          name="notes"
                          label="Catatan"
                          multiline
                          minRows={2}
                        />

                        <Box>
                          <Button
                            type="submit"
                            variant="contained"
                            disabled={isPending}
                          >
                            Upload Dokumen
                          </Button>
                        </Box>
                      </Stack>
                    </Box>
                  </CardContent>
                </Card>
              ) : null}

              {asset.documents.length === 0 ? (
                <Alert severity="info">Dokumen asset belum tersedia.</Alert>
              ) : (
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Judul</TableCell>
                        <TableCell>Tipe</TableCell>
                        <TableCell>File</TableCell>
                        <TableCell>Ukuran</TableCell>
                        <TableCell>Upload</TableCell>
                        <TableCell align="center">Aksi</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {asset.documents.map((document) => (
                        <TableRow key={document.id} hover>
                          <TableCell>
                            <Stack spacing={0.5}>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {document.title}
                              </Typography>
                              {document.notes ? (
                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                >
                                  {document.notes}
                                </Typography>
                              ) : null}
                            </Stack>
                          </TableCell>
                          <TableCell>{document.documentType}</TableCell>
                          <TableCell>{document.fileName}</TableCell>
                          <TableCell>{formatBytes(document.sizeBytes)}</TableCell>
                          <TableCell>{formatDateTime(document.createdAt)}</TableCell>
                          <TableCell align="center">
                            <Stack
                              direction="row"
                              spacing={1}
                              sx={{ 
                              justifyContent: "center" }}
                            >
                              {document.publicUrl ? (
                                <Button
                                  size="small"
                                  component={Link}
                                  href={document.publicUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  endIcon={<OpenInNewIcon />}
                                >
                                  Buka
                                </Button>
                              ) : null}

                              {canManage ? (
                                <Button
                                  size="small"
                                  color="error"
                                  startIcon={<DeleteOutlinedIcon />}
                                  disabled={isPending}
                                  onClick={() => setDocumentToDelete(document.id)}
                                >
                                  Hapus
                                </Button>
                              ) : null}
                            </Stack>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Stack>
          </TabPanel>

          <TabPanel value={tab} index={4}>
            {asset.movements.length === 0 ? (
              <Alert severity="info">Histori pergerakan asset belum tersedia.</Alert>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Tanggal</TableCell>
                      <TableCell>Tipe</TableCell>
                      <TableCell>Dari</TableCell>
                      <TableCell>Ke</TableCell>
                      <TableCell>Catatan</TableCell>
                      <TableCell>User</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {asset.movements.map((movement) => (
                      <TableRow key={movement.id} hover>
                        <TableCell>{formatDateTime(movement.createdAt)}</TableCell>
                        <TableCell>{movement.movementType}</TableCell>
                        <TableCell>
                          <Stack spacing={0.5}>
                            <Typography variant="caption">
                              Cabang: {movement.fromBranchName ?? "-"}
                            </Typography>
                            <Typography variant="caption">
                              Department: {movement.fromDepartmentName ?? "-"}
                            </Typography>
                            <Typography variant="caption">
                              Lokasi: {movement.fromLocationName ?? "-"}
                            </Typography>
                            <Typography variant="caption">
                              PIC: {movement.fromPicName ?? "-"}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>
                          <Stack spacing={0.5}>
                            <Typography variant="caption">
                              Cabang: {movement.toBranchName ?? "-"}
                            </Typography>
                            <Typography variant="caption">
                              Department: {movement.toDepartmentName ?? "-"}
                            </Typography>
                            <Typography variant="caption">
                              Lokasi: {movement.toLocationName ?? "-"}
                            </Typography>
                            <Typography variant="caption">
                              PIC: {movement.toPicName ?? "-"}
                            </Typography>
                          </Stack>
                        </TableCell>
                        <TableCell>{movement.notes ?? "-"}</TableCell>
                        <TableCell>{movement.changedByName ?? "-"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>

          <TabPanel value={tab} index={5}>
            <AssetQrPanel
              assetId={asset.id}
              assetCode={asset.assetCode}
              assetName={asset.name}
              departmentName={asset.currentDepartmentName}
              canManage={canManage}
            />
          </TabPanel>
        </Box>
      </Paper>

      <ConfirmDialog
        open={Boolean(photoToDelete)}
        title="Hapus foto asset?"
        description="File foto akan dihapus dari database dan folder upload lokal."
        confirmText="Hapus"
        loading={isPending}
        onClose={() => setPhotoToDelete(null)}
        onConfirm={() => {
          if (!photoToDelete) return;

          const deletedId = photoToDelete;
          setPhotoToDelete(null);

          runAction(() => deleteAssetPhoto(asset.id, deletedId));
        }}
      />

      <ConfirmDialog
        open={Boolean(documentToDelete)}
        title="Hapus dokumen asset?"
        description="File dokumen akan dihapus dari database dan folder upload lokal."
        confirmText="Hapus"
        loading={isPending}
        onClose={() => setDocumentToDelete(null)}
        onConfirm={() => {
          if (!documentToDelete) return;

          const deletedId = documentToDelete;
          setDocumentToDelete(null);

          runAction(() => deleteAssetDocument(asset.id, deletedId));
        }}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Stack>
  );
}