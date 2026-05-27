import { auth } from "@/auth";
import { hasPermission, type Permission } from "@/features/auth/permissions";

export async function getOptionalSession() {
    return auth();
}

export async function optionalHasPermission(permission: Permission) {
    const session = await auth();

    if (!session?.user) {
        return {
            session: null,
            hasAccess: false,
        };
    }

    return {
        session,
        hasAccess: hasPermission(session.user.role, permission),
    }
}