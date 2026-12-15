import type { CustomerAppointment } from "@/lib/customer/customer.types";

export type AppointmentTab = "upcoming" | "past" | "cancelled";

export type AppointmentGroups = Record<AppointmentTab, CustomerAppointment[]>;

export type CustomerAppointmentsProps = {
  groups?: AppointmentGroups;
  error?: { kind: string; message?: string; status?: number };
  loading?: boolean;
};

export type AppointmentTabsProps = {
  groups: AppointmentGroups;
  tab: AppointmentTab;
  onChange: (tab: AppointmentTab) => void;
};

export type AppointmentListProps = {
  tab: AppointmentTab;
  appointments: CustomerAppointment[];
  onReschedule: (appointment: CustomerAppointment) => void;
};

export type AppointmentsState = {
  groups: AppointmentGroups;
  cancel: (id: string) => void;
  reschedule: (updated: CustomerAppointment) => void;
};

export type CancelFlowState = {
  target?: CustomerAppointment;
  close: () => void;
  confirm: (reason: string) => Promise<boolean>;
};

export type UseCancelFlowParams = {
  groups: AppointmentGroups;
  onCancel: (id: string, reason: string) => Promise<boolean>;
};

export type CancelModalProps = {
  appointment?: CustomerAppointment;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  cancelling?: boolean;
};

export type RescheduleModalProps = {
  appointment?: CustomerAppointment;
  onClose: () => void;
  onConfirm: (startsAt: string) => void;
  rescheduling?: boolean;
};

export type RescheduleFlowState = {
  target?: CustomerAppointment;
  open: (appointment: CustomerAppointment) => void;
  close: () => void;
  confirm: (startsAt: string) => Promise<CustomerAppointment | false>;
};

export type UseRescheduleFlowParams = {
  groups: AppointmentGroups;
  onReschedule: (
    id: string,
    dto: { startsAt: string; branchId: string; veterinarianId: string },
  ) => Promise<CustomerAppointment | false>;
};
