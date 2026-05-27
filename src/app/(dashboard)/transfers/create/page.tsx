import PageHeader from "@/components/layout/PageHeader";
import { TransferForm } from "@/features/transfers/components/TransferForm";
import { getTransferFormOptions } from "@/features/transfers/options/actions";
import { requirePermission } from "@/lib/auth/require-permission";

export default async function CreateTransferPage() {
  await requirePermission("transfers_create");

  const options = await getTransferFormOptions();

  return (
    <>
      <PageHeader
        title="Request Transfer Asset"
        description="Buat request pemindahan asset ke cabang, department, lokasi, atau PIC baru."
      />

      <TransferForm options={options} />
    </>
  );
}