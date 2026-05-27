import { AppShell } from "@/components/layout/AppShell";
import { requireAuth } from "@/lib/auth/require-auth";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await requireAuth();

    return <AppShell session={session}>{children}</AppShell>;
}