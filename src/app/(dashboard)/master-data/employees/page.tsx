import PageHeader from "@/components/layout/PageHeader";
import { requirePermission } from "@/lib/auth/require-permission";
import { hasPermission } from "@/features/auth/permissions";
import { EmployeesClient } from "@/features/master-data/employees/EmployeesClient";
import { getEmployees } from "@/features/master-data/employees/actions";
import { getBranchOptions, getDepartmentOptions, getLocationOptions, getUserOptions } from "@/features/master-data/options/actions";

export default async function EmployeesPage() {
    const session = await requirePermission("master_data_view");

    const canManage = hasPermission(session.user.role, "master_data_manage");

    const [
        initialData,
        branchOptions,
        departmentOptions,
        locationOptions,
        userOptions,
    ] = await Promise.all([
        getEmployees({
            page: 0,
            pageSize: 10,
            search: "",
            orderBy: "name",
            order: "asc",
        }),
        getBranchOptions(),
        getDepartmentOptions(),
        getLocationOptions(),
        getUserOptions(),
    ]);

    return (
        <>
            <PageHeader
                title="Karyawan / PIC Asset"
                description="Kelola data karyawan dan PIC yang akan bertanggung jawab terhadap asset."
            />

            <EmployeesClient
                initialRows={initialData.rows}
                initialTotal={initialData.total}
                branchOptions={branchOptions}
                departmentOptions={departmentOptions}
                locationOptions={locationOptions}
                userOptions={userOptions}
                canManage={canManage}
            />
        </>
    );
}