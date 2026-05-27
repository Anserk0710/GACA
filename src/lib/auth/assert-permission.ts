import { auth } from "@/auth";
import { hasPermission, type Permission } from "@/features/auth/permissions";

export async function assertPermission(permission: Permission) {
    const session = await auth();

    if (!session?.user) {
        throw new Error("UNAUTHORIZED");
    }

    if (!hasPermission(session.user.role, permission)) {
        throw new Error("FORBIDDEN");
    }

    return session;
}