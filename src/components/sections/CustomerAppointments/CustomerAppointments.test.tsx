import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cancelMock = vi.fn();
const rescheduleMock = vi.fn();
const availabilityMock = vi.fn();
const replace = vi.fn();
let query = "";

vi.mock("@/app/app/(portal)/appointments/actions", () => ({
  cancelAppointmentAction: (...args: unknown[]) => cancelMock(...args),
  rescheduleAppointmentAction: (...args: unknown[]) => rescheduleMock(...args),
  getRescheduleAvailabilityAction: (...args: unknown[]) => availabilityMock(...args),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(query),
}));

import { ToastProvider } from "@/components/ui/Toast";

import { CustomerAppointments } from "./CustomerAppointments";
import { defaultGroups, moveAppointment } from "./CustomerAppointments.utils";
import { CUSTOMER_APPOINTMENTS } from "@/lib/customer/customer.constants";

const APPOINTMENT = CUSTOMER_APPOINTMENTS[0];

function renderPage() {
  return render(
    <ToastProvider>
      <CustomerAppointments />
    </ToastProvider>,
  );
}

describe("CustomerAppointments", () => {
  beforeEach(() => {
    cancelMock.mockReset();
    rescheduleMock.mockReset();
    availabilityMock.mockReset();
    replace.mockClear();
    availabilityMock.mockResolvedValue({
      ok: true,
      data: {
        availableSlots: [
          { startsAt: "2026-10-10T10:00:00-04:00", localTime: "10:00 AM" },
          { startsAt: "2026-10-10T10:20:00-04:00", localTime: "10:20 AM" },
        ],
      },
    });
  });

  it("shows the upcoming appointments with their count and the notice", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Appointments" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Upcoming/ })).toHaveTextContent("2");
    expect(screen.getByText("Rabies booster")).toBeInTheDocument();
    expect(screen.getByText("Annual check-up")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Chat on WhatsApp" })).toBeInTheDocument();
  });

  it("shows an empty state in the tabs without appointments", async () => {
    renderPage();
    await userEvent.click(screen.getByRole("tab", { name: "Past" }));
    expect(screen.getByText("No past appointments")).toBeInTheDocument();
    expect(screen.queryByText("Rabies booster")).not.toBeInTheDocument();
  });

  it("opens the reschedule dialog when the reschedule button is clicked", async () => {
    rescheduleMock.mockResolvedValue(APPOINTMENT);
    query = "reschedule=rabies-booster";
    renderPage();
    expect(screen.getByRole("dialog", { name: "Move appointment" })).toBeInTheDocument();
  });

  it("reschedules an appointment for real when the backend confirms it", async () => {
    rescheduleMock.mockResolvedValue({
      ok: true,
      data: { idAppointment: "rabies-booster", startsAt: "2026-10-10T10:00:00-04:00", endsAt: "2026-10-10T10:20:00-04:00" },
    });
    availabilityMock.mockResolvedValue({
      ok: true,
      data: {
        availableSlots: [
          { startsAt: "2026-10-10T10:00:00-04:00", localTime: "10:00 AM" },
        ],
      },
    });
    query = "reschedule=rabies-booster";
    renderPage();
    await userEvent.click(screen.getAllByRole("button", { name: "Reschedule" })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Monday, December 14, 2026" }));
    await userEvent.click(screen.getByRole("button", { name: "10:00 AM" }));
    await userEvent.click(screen.getByRole("button", { name: "Move appointment" }));
    expect(rescheduleMock).toHaveBeenCalledWith("rabies-booster", {
      startsAt: "2026-10-10T10:00:00-04:00",
      branchId: "branch-main",
      veterinarianId: "shirley",
    });
    expect(replace).toHaveBeenCalledWith("/app/appointments");
    expect(screen.getByText("Appointment moved. We emailed you the new time.")).toBeInTheDocument();
    // The card now shows the new time, not the old one
    expect(screen.getByText("10:00 AM")).toBeInTheDocument();
    expect(screen.queryByText("9:30 AM")).not.toBeInTheDocument();
  });

  it("keeps the appointment in its group when the backend rejects rescheduling", async () => {
    rescheduleMock.mockResolvedValue({ ok: false, message: "Only pending or confirmed appointments can be rescheduled" });
    availabilityMock.mockResolvedValue({
      ok: true,
      data: {
        availableSlots: [
          { startsAt: "2026-10-10T10:00:00-04:00", localTime: "10:00 AM" },
        ],
      },
    });
    query = "reschedule=rabies-booster";
    renderPage();
    await userEvent.click(screen.getAllByRole("button", { name: "Reschedule" })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Monday, December 14, 2026" }));
    await userEvent.click(screen.getByRole("button", { name: "10:00 AM" }));
    await userEvent.click(screen.getByRole("button", { name: "Move appointment" }));
    expect(screen.getByText("Only pending or confirmed appointments can be rescheduled")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: /Upcoming/ }));
    expect(screen.getByText("Rabies booster")).toBeInTheDocument();
  });

  it("links each card to the cancel dialog", () => {
    renderPage();
    expect(screen.getAllByRole("link", { name: /Cancel/ })[0]).toHaveAttribute("href", "/app/appointments?cancel=rabies-booster");
  });

  it("cancels an appointment for real when the backend confirms it", async () => {
    cancelMock.mockResolvedValue({ ok: true });
    query = "cancel=rabies-booster";
    renderPage();
    expect(screen.getByRole("dialog", { name: "Can't make it? Reschedule instead" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("textbox", { name: /Reason for cancellation/ }));
    await userEvent.type(screen.getByRole("textbox", { name: /Reason for cancellation/ }), "Changed plans");
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));
    expect(cancelMock).toHaveBeenCalledWith("rabies-booster", "Changed plans");
    expect(replace).toHaveBeenCalledWith("/app/appointments");
    expect(screen.getByText("Appointment cancelled. We emailed you a confirmation.")).toBeInTheDocument();
  });

  it("keeps the appointment in its group when the backend rejects the cancellation", async () => {
    cancelMock.mockResolvedValue({ ok: false, message: "Only pending or confirmed appointments can be cancelled" });
    query = "cancel=rabies-booster";
    renderPage();
    await userEvent.click(screen.getByRole("textbox", { name: /Reason for cancellation/ }));
    await userEvent.type(screen.getByRole("textbox", { name: /Reason for cancellation/ }), "Changed plans");
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));
    expect(screen.getByText("Only pending or confirmed appointments can be cancelled")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: /Upcoming/ }));
    expect(screen.getByText("Rabies booster")).toBeInTheDocument();
  });

  it("does not allow cancelling without a reason", async () => {
    query = "cancel=rabies-booster";
    renderPage();
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));
    expect(cancelMock).not.toHaveBeenCalled();
  });
});

describe("CustomerAppointments edge cases", () => {
  it("offers to book when every upcoming appointment was cancelled", async () => {
    cancelMock.mockResolvedValue({ ok: true });
    query = "cancel=rabies-booster";
    const { rerender } = renderPage();
    await userEvent.click(screen.getByRole("textbox", { name: /Reason for cancellation/ }));
    await userEvent.type(screen.getByRole("textbox", { name: /Reason for cancellation/ }), "Changed plans");
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));
    query = "cancel=annual-checkup";
    rerender(
      <ToastProvider>
        <CustomerAppointments />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByRole("textbox", { name: /Reason for cancellation/ }));
    await userEvent.type(screen.getByRole("textbox", { name: /Reason for cancellation/ }), "Changed plans");
    await userEvent.click(screen.getByRole("button", { name: "Cancel appointment" }));
    expect(screen.getByText("No upcoming appointments")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Book a visit" }).length).toBeGreaterThan(0);
  });
});

describe("customer appointments utils", () => {
  it("leaves the groups as they are when the appointment is not there", () => {
    const groups = defaultGroups();
    expect(moveAppointment(groups, "nobody", "upcoming", "cancelled")).toBe(groups);
  });

  it("moves an appointment and changes its status", () => {
    const moved = moveAppointment(defaultGroups(), "rabies-booster", "upcoming", "cancelled");
    expect(moved.cancelled[0].status).toBe("cancelled");
    expect(moved.upcoming.map((appointment) => appointment.id)).not.toContain("rabies-booster");
  });
});

describe("CustomerAppointments loading and error states", () => {
  it("shows a loading indicator while loading", () => {
    render(
      <ToastProvider>
        <CustomerAppointments loading />
      </ToastProvider>,
    );
    expect(screen.getByText(/Loading your appointments/)).toBeInTheDocument();
  });

  it("shows an error message when the backend fails", () => {
    render(
      <ToastProvider>
        <CustomerAppointments error={{ kind: "server", message: "Try again later." }} />
      </ToastProvider>,
    );
    expect(screen.getByText("Could not load your appointments")).toBeInTheDocument();
    expect(screen.getByText("Try again later.")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Upcoming/ })).not.toBeInTheDocument();
  });
});
