import { redirect } from "next/navigation";

import { requireAuth } from "@/lib/auth/require-auth";
import { hasPermission, type Permission, } from "@/features/auth/permissions";

export async function requirePermission(permission: Permission) {
    const session = await requireAuth();

    if (!hasPermission(session.user.role, permission)) {
        redirect("/unauthorized");
    }

    return session;
}