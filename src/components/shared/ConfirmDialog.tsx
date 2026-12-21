"use client";
import { Modal } from "antd";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  loading = false,
  onClose,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onCancel={loading ? undefined : onClose}
      onOk={onConfirm}
      confirmLoading={loading}
      okText={confirmText}
      cancelText={cancelText}
      okButtonProps={{ danger: true }}
      cancelButtonProps={{ disabled: loading }}
    >
      {description}
    </Modal>
  );
}
