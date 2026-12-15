import type { Metadata } from "next";

import { StaffShell } from "@/components/sections/StaffShell";
import { ToastProvider } from "@/components/ui/Toast";
import { requireRole } from "@/lib/auth/auth.access";
import { loadData } from "@/lib/api/api.guard";
import { getMyBranches } from "@/lib/api/staff.api";
import { loadNotificationsSource } from "@/lib/notifications/notifications.source";
import { NO_INDEX } from "@/lib/site/seo.constants";

import type { StaffLayoutProps } from "./layout.types";

export const metadata: Metadata = {
    robots: NO_INDEX,
    title: "Staff · CONVET",
};

/**
 * Layout of the staff area: every page under `/staff` shares the sidebar and the top bar, and the toasts survive navigation.
 * The bell and the notifications page show the user's notifications from the backend.
 *
 * @param props Props of the layout, see {@link StaffLayoutProps}.
 * @param props.children Page of the staff area.
 * @returns The rendered element.
 */
export default async function StaffLayout({
    children,
}: StaffLayoutProps) {
    const user = await requireRole(["STAFF", "ADMIN"]);
    const { data: branches, error: branchesError } = await loadData(() => getMyBranches());
    const notifications = await loadNotificationsSource("staff");

    return (
        <ToastProvider>
            <StaffShell user={{ name: `${user.firstName} ${user.lastName}` }} notifications={notifications} branches={branches ?? []} branchesError={branchesError?.message}>
                {children}
            </StaffShell>
        </ToastProvider>
    );
}
