"use client";

import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import EditNoteIcon from "@mui/icons-material/EditNote";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import RateReviewIcon from "@mui/icons-material/RateReview";
import TaskAltIcon from "@mui/icons-material/TaskAlt";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Divider from "@mui/material/Divider";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Step from "@mui/material/Step";
import StepLabel from "@mui/material/StepLabel";
import Stepper from "@mui/material/Stepper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

import {
  SignaturePad,
  type SignaturePadHandle,
} from "@/components/form/SignaturePad";
import {
  approveTransfer,
  completeTransfer,
  markTransferUnderReview,
  receiveTransferAsset,
  rejectTransfer,
  releaseTransferAsset,
  requestTransferRevision,
  revokeTransferPublicDocument,
  type TransferDetail,
} from "@/features/transfers/actions";
import { TransferStatusChip } from "@/features/transfers/components/TransferChips";

type TransferDetailClientProps = {
  transfer: TransferDetail;
  canReview: boolean;
  canRelease: boolean;
  canReceive: boolean;
  canPdf: boolean;
};

type DialogMode = "approve" | "reject" | "revision" | null;
type SignatureMode = "release" | "receive" | null;

const steps = [
  "Requested",
  "Review",
  "Approved",
  "Released",
  "Received",
  "Completed",
];

function getActiveStep(status: TransferDetail["status"]) {
  const map: Record<TransferDetail["status"], number> = {
    REQUESTED: 0,
    UNDER_REVIEW: 1,
    REVISION_REQUESTED: 1,
    APPROVED: 2,
    REJECTED: 1,
    RELEASED: 3,
    RECEIVED: 4,
    COMPLETED: 5,
    CANCELLED: 0,
  };

  return map[status];
}

function formatDateTime(value: string | null) {
  if (!value) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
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
    <Stack spacing={0.5}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {value || "-"}
      </Typography>
    </Stack>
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

export function TransferDetailClient({
  transfer,
  canReview,
  canRelease,
  canReceive,
  canPdf,
}: TransferDetailClientProps) {
  const router = useRouter();
  const signatureRef = useRef<SignaturePadHandle | null>(null);

  const [isPending, startTransition] = useTransition();
  const [dialogMode, setDialogMode] = useState<DialogMode>(null);
  const [notes, setNotes] = useState("");
  const [signatureMode, setSignatureMode] = useState<SignatureMode>(null);
  const [signerName, setSignerName] = useState("");
  const [signerTitle, setSignerTitle] = useState("");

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

  function refreshAfter(result: { success: boolean; message: string }) {
    if (!result.success) {
      showMessage("error", result.message);
      return;
    }

    showMessage("success", result.message);
    router.refresh();
  }

  function runAction(
    callback: () => Promise<{ success: boolean; message: string }>,
  ) {
    startTransition(() => {
      void (async () => {
        const result = await callback();
        refreshAfter(result);
      })();
    });
  }

  function submitReviewDialog() {
    if (!dialogMode) return;

    startTransition(() => {
      void (async () => {
        const result =
          dialogMode === "approve"
            ? await approveTransfer(transfer.id, { notes })
            : dialogMode === "reject"
              ? await rejectTransfer(transfer.id, { rejectReason: notes })
              : await requestTransferRevision(transfer.id, {
                  revisionNotes: notes,
                });

        if (!result.success) {
          showMessage("error", result.message);
          return;
        }

        setDialogMode(null);
        setNotes("");
        showMessage("success", result.message);
        router.refresh();
      })();
    });
  }

  function submitSignatureDialog() {
    if (!signatureMode) return;

    const signature = signatureRef.current;

    if (!signature || signature.isEmpty()) {
      showMessage("error", "Tanda tangan wajib diisi.");
      return;
    }

    const signatureImageUrl = signature.toDataUrl();

    startTransition(() => {
      void (async () => {
        const payload = {
          signerName,
          signerTitle,
          signatureImageUrl,
        };

        const result =
          signatureMode === "release"
            ? await releaseTransferAsset(transfer.id, payload)
            : await receiveTransferAsset(transfer.id, payload);

        if (!result.success) {
          showMessage("error", result.message);
          return;
        }

        setSignatureMode(null);
        setSignerName("");
        setSignerTitle("");
        signature.clear();
        showMessage("success", result.message);
        router.refresh();
      })();
    });
  }

  function openPdf() {
    window.open(`/transfers/${transfer.id}/print`, "_blank");
  }

  const reviewDialogTitle =
    dialogMode === "approve"
      ? "Approve Transfer"
      : dialogMode === "reject"
        ? "Reject Transfer"
        : "Minta Revisi Transfer";

  const reviewFieldLabel =
    dialogMode === "approve"
      ? "Catatan GA"
      : dialogMode === "reject"
        ? "Alasan Reject"
        : "Catatan Revisi";

  return (
    <>
      <Stack spacing={2}>
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                sx={{
                  alignItems: {
                    xs: "stretch",
                    md: "center",
                  },
                  justifyContent: "space-between",
                }}
              >
                <Box>
                  <Typography variant="h5" sx={{ fontWeight: 800 }}>
                    {transfer.transferNumber}
                  </Typography>
                  <Typography color="text.secondary">
                    {transfer.assetCode} - {transfer.assetName}
                  </Typography>
                </Box>

                <TransferStatusChip status={transfer.status} />
              </Stack>

              <Stepper
                activeStep={getActiveStep(transfer.status)}
                alternativeLabel
              >
                {steps.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Informasi Transfer
              </Typography>
              <Divider />

              <InfoGrid>
                <InfoRow
                  label="Asset"
                  value={`${transfer.assetCode} - ${transfer.assetName}`}
                />
                <InfoRow label="Status Asset" value={transfer.assetStatus} />
                <InfoRow label="Requester" value={transfer.requestedByName} />
                <InfoRow
                  label="Tanggal Request"
                  value={formatDateTime(transfer.requestedAt)}
                />
                <InfoRow label="Reviewer GA" value={transfer.reviewedByName} />
                <InfoRow
                  label="Tanggal Review"
                  value={formatDateTime(transfer.reviewedAt)}
                />
                <InfoRow
                  label="Tanggal Release"
                  value={formatDateTime(transfer.releasedAt)}
                />
                <InfoRow
                  label="Tanggal Receive"
                  value={formatDateTime(transfer.receivedAt)}
                />
                <InfoRow
                  label="Tanggal Completed"
                  value={formatDateTime(transfer.completedAt)}
                />
              </InfoGrid>

              <InfoRow label="Alasan Transfer" value={transfer.reason} />

              {transfer.gaNotes ? (
                <Alert severity="info">Catatan GA: {transfer.gaNotes}</Alert>
              ) : null}

              {transfer.rejectReason ? (
                <Alert severity="error">
                  Alasan reject: {transfer.rejectReason}
                </Alert>
              ) : null}

              {transfer.revisionNotes ? (
                <Alert severity="warning">
                  Catatan revisi: {transfer.revisionNotes}
                </Alert>
              ) : null}
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Lokasi dan PIC
              </Typography>
              <Divider />

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                  gap: 2,
                }}
              >
                <Card variant="outlined">
                  <CardContent>
                    <Stack spacing={1.5}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                        Asal
                      </Typography>
                      <InfoRow label="Cabang" value={transfer.fromBranchName} />
                      <InfoRow
                        label="Department"
                        value={transfer.fromDepartmentName}
                      />
                      <InfoRow
                        label="Lokasi"
                        value={transfer.fromLocationName}
                      />
                      <InfoRow label="PIC" value={transfer.fromPicName} />
                    </Stack>
                  </CardContent>
                </Card>

                <Card variant="outlined">
                  <CardContent>
                    <Stack spacing={1.5}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                        Tujuan
                      </Typography>
                      <InfoRow label="Cabang" value={transfer.toBranchName} />
                      <InfoRow
                        label="Department"
                        value={transfer.toDepartmentName}
                      />
                      <InfoRow label="Lokasi" value={transfer.toLocationName} />
                      <InfoRow label="PIC" value={transfer.toPicName} />
                    </Stack>
                  </CardContent>
                </Card>
              </Box>
            </Stack>
          </CardContent>
        </Card>

        {transfer.status === "COMPLETED" ? (
          <Card variant="outlined" sx={{ borderRadius: 3 }}>
            <CardContent>
              <Stack spacing={2}>
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  Public Verification Document
                </Typography>
                <Divider />

                {transfer.publicDocument ? (
                  transfer.publicDocument.revokedAt ? (
                    <Alert severity="warning">
                      Link public dokumen sudah dinonaktifkan pada{" "}
                      {formatDateTime(transfer.publicDocument.revokedAt)}.
                    </Alert>
                  ) : (
                    <Stack spacing={1.5}>
                      <Alert severity="success">
                        Dokumen public aktif dan dapat diverifikasi melalui QR
                        BA.
                      </Alert>

                      <Typography
                        variant="body2"
                        sx={{
                          wordBreak: "break-all",
                          fontFamily: "monospace",
                        }}
                      >
                        {transfer.publicDocument.publicUrl}
                      </Typography>

                      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                        <Button
                          component={Link}
                          href={transfer.publicDocument.publicUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          variant="outlined"
                          endIcon={<OpenInNewIcon />}
                        >
                          Buka Public BA
                        </Button>

                        {canReview ? (
                          <Button
                            variant="outlined"
                            color="error"
                            startIcon={<LinkOffIcon />}
                            disabled={isPending}
                            onClick={() =>
                              runAction(() =>
                                revokeTransferPublicDocument(transfer.id),
                              )
                            }
                          >
                            Revoke Link
                          </Button>
                        ) : null}
                      </Stack>
                    </Stack>
                  )
                ) : (
                  <Alert severity="info">
                    Link public akan dibuat otomatis saat PDF/BA dicetak atau
                    saat transfer completed.
                  </Alert>
                )}
              </Stack>
            </CardContent>
          </Card>
        ) : null}

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Aksi
              </Typography>
              <Divider />

              <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
                {canReview &&
                (transfer.status === "REQUESTED" ||
                  transfer.status === "REVISION_REQUESTED") ? (
                  <Button
                    variant="outlined"
                    startIcon={<RateReviewIcon />}
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => markTransferUnderReview(transfer.id))
                    }
                  >
                    Mulai Review
                  </Button>
                ) : null}

                {canReview &&
                (transfer.status === "REQUESTED" ||
                  transfer.status === "UNDER_REVIEW" ||
                  transfer.status === "REVISION_REQUESTED") ? (
                  <>
                    <Button
                      variant="contained"
                      color="success"
                      startIcon={<CheckCircleOutlinedIcon />}
                      disabled={isPending}
                      onClick={() => setDialogMode("approve")}
                    >
                      Approve
                    </Button>

                    <Button
                      variant="outlined"
                      color="error"
                      disabled={isPending}
                      onClick={() => setDialogMode("reject")}
                    >
                      Reject
                    </Button>

                    <Button
                      variant="outlined"
                      color="warning"
                      startIcon={<EditNoteIcon />}
                      disabled={isPending}
                      onClick={() => setDialogMode("revision")}
                    >
                      Minta Revisi
                    </Button>
                  </>
                ) : null}

                {canRelease && transfer.status === "APPROVED" ? (
                  <Button
                    variant="contained"
                    startIcon={<TaskAltIcon />}
                    disabled={isPending}
                    onClick={() => setSignatureMode("release")}
                  >
                    Release Asset
                  </Button>
                ) : null}

                {canReceive && transfer.status === "RELEASED" ? (
                  <Button
                    variant="contained"
                    startIcon={<TaskAltIcon />}
                    disabled={isPending}
                    onClick={() => setSignatureMode("receive")}
                  >
                    Receive Asset
                  </Button>
                ) : null}

                {canReview && transfer.status === "RECEIVED" ? (
                  <Button
                    variant="contained"
                    color="success"
                    disabled={isPending}
                    onClick={() =>
                      runAction(() => completeTransfer(transfer.id))
                    }
                  >
                    Complete Transfer
                  </Button>
                ) : null}

                {canPdf && transfer.status === "COMPLETED" ? (
                  <Button
                    variant="outlined"
                    startIcon={<PictureAsPdfIcon />}
                    disabled={isPending}
                    onClick={openPdf}
                  >
                    PDF Serah Terima
                  </Button>
                ) : null}

                <Button
                  component={Link}
                  href={`/assets/${transfer.assetId}`}
                  variant="outlined"
                >
                  Buka Asset
                </Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Tanda Tangan Internal
              </Typography>
              <Divider />

              {transfer.signatures.length === 0 ? (
                <Alert severity="info">Belum ada tanda tangan.</Alert>
              ) : (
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
                  {transfer.signatures.map((signature) => (
                    <Card key={signature.id} variant="outlined">
                      <CardContent>
                        <Stack spacing={1}>
                          <Typography sx={{ fontWeight: 800 }}>
                            {signature.signatureRole}
                          </Typography>

                          <Image
                            src={signature.signatureImageUrl}
                            alt={signature.signerName}
                            width={480}
                            height={140}
                            unoptimized
                            style={{
                              width: "100%",
                              height: 140,
                              objectFit: "contain",
                              border: "1px solid #E5E7EB",
                              borderRadius: 8,
                              background: "white",
                            }}
                          />

                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {signature.signerName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {signature.signerTitle ?? "-"} •{" "}
                            {formatDateTime(signature.signedAt)}
                          </Typography>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Box>
              )}
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent>
            <Stack spacing={2}>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>
                Timeline / Movement
              </Typography>
              <Divider />

              {transfer.movements.length === 0 ? (
                <Alert severity="info">
                  Movement akan tercatat saat transfer completed.
                </Alert>
              ) : (
                <Stack spacing={1.5}>
                  {transfer.movements.map((movement) => (
                    <Card key={movement.id} variant="outlined">
                      <CardContent>
                        <Stack spacing={0.5}>
                          <Typography sx={{ fontWeight: 800 }}>
                            {movement.movementType}
                          </Typography>
                          <Typography variant="body2">
                            {movement.fromLocationName ?? "-"} →{" "}
                            {movement.toLocationName ?? "-"}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {movement.notes ?? "-"} •{" "}
                            {formatDateTime(movement.createdAt)} •{" "}
                            {movement.changedByName ?? "-"}
                          </Typography>
                        </Stack>
                      </CardContent>
                    </Card>
                  ))}
                </Stack>
              )}
            </Stack>
          </CardContent>
        </Card>
      </Stack>

      <Dialog
        open={Boolean(dialogMode)}
        onClose={() => setDialogMode(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>{reviewDialogTitle}</DialogTitle>
        <DialogContent>
          <TextField
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            label={reviewFieldLabel}
            multiline
            minRows={4}
            fullWidth
            sx={{ mt: 1 }}
            required={dialogMode !== "approve"}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogMode(null)} disabled={isPending}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={submitReviewDialog}
            disabled={isPending}
          >
            Submit
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={Boolean(signatureMode)}
        onClose={() => setSignatureMode(null)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>
          {signatureMode === "release"
            ? "Release Asset - PIC Lama"
            : "Receive Asset - PIC Baru"}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              value={signerName}
              onChange={(event) => setSignerName(event.target.value)}
              label="Nama Penanda Tangan"
              required
            />
            <TextField
              value={signerTitle}
              onChange={(event) => setSignerTitle(event.target.value)}
              label="Jabatan"
            />
            <SignaturePad ref={signatureRef} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSignatureMode(null)} disabled={isPending}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={submitSignatureDialog}
            disabled={isPending}
          >
            Submit Tanda Tangan
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar((current) => ({ ...current, open: false }))}
      >
        <Alert severity={snackbar.severity} variant="filled">
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}