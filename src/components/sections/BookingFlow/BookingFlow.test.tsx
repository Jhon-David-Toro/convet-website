import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { PetItem } from "@/lib/customer/customer.types";
import type { BranchServiceDto } from "@/lib/api/branches.contract";
import { pickOption } from "@/test/pickOption";
import { BookingFlow } from "./BookingFlow";
import { EMPTY_SELECTION } from "./BookingFlow.constants";
import {
  barSummaryLine,
  bookingSummary,
  calendarFileHref,
  canContinueFrom,
  confirmedAppointment,
  confirmedTitle,
  freeChangeDeadline,
  petName,
  stepAt,
  stepCopy,
} from "./BookingFlow.utils";
import type { BookingFlowProps } from "./BookingFlow.types";
import { NextAvailableButton } from "./parts/NextAvailableButton";

const WAIT = { timeout: 3000 };

const PETS: PetItem[] = [
  {
    id: "luna",
    name: "Luna",
    subject: "cat",
    summary: "Female cat",
    profileLine: "Cat · 3 years old",
    microchip: "123456789",
    weight: "4.2 kg",
    weightDate: "2026-10-01",
    vet: "Dr. Shirley",
  },
  {
    id: "milo",
    name: "Milo",
    subject: "dog",
    summary: "Male dog",
    profileLine: "Dog · 2 years old",
    microchip: "987654321",
    weight: "8.5 kg",
    weightDate: "2026-10-01",
    vet: "Dr. Shirley",
  },
];

const BRANCH_SERVICES: BranchServiceDto[] = [
  {
    idBranchService: "bs-consultations",
    branchId: "branch-1",
    serviceId: "service-1",
    isActive: true,
    service: {
      idService: "service-1",
      name: "Consultation",
      slug: "consultations",
      description: "General consultation",
      shortDescription: "Check-up",
      isPublished: true,
      isActive: true,
      categoryId: "cat-1",
      category: {
        idCategory: "cat-1",
        name: "General",
        slug: "general",
        description: "General care",
        isActive: true,
      },
    },
    prices: [],
  },
  {
    idBranchService: "bs-vaccinations",
    branchId: "branch-1",
    serviceId: "service-2",
    isActive: true,
    service: {
      idService: "service-2",
      name: "Vaccination",
      slug: "vaccinations",
      description: "Core and lifestyle vaccines",
      shortDescription: "Vaccines",
      isPublished: true,
      isActive: true,
      categoryId: "cat-1",
      category: {
        idCategory: "cat-1",
        name: "General",
        slug: "general",
        description: "General care",
        isActive: true,
      },
    },
    prices: [],
  },
];

const SELECTION = {
  petId: "luna",
  serviceId: "vaccinations",
  branchServiceId: "bs-vaccinations",
  serviceName: "Vaccination",
  vetId: "shirley",
  date: "2026-10-09",
  time: "9:30 AM",
  notes: "",
  whatsapp: true,
};

/**
 * Renders the booking flow with the customer's registered pets.
 */
function renderBookingFlow(
  props: Omit<BookingFlowProps, "pets" | "branchServices"> & {
    pets?: PetItem[];
    branchServices?: BranchServiceDto[];
  } = {},
) {
  const { pets = PETS, branchServices = BRANCH_SERVICES, ...bookingProps } = props;

  return render(
    <BookingFlow pets={pets} branchServices={branchServices} {...bookingProps} />,
  );
}

/**
 * Presses the "Continue" button of the current step.
 */
async function next() {
  await userEvent.click(
    screen.getAllByRole("button", { name: "Continue" })[0],
  );
}

/**
 * Walks through the booking steps until the review.
 *
 * Selects Luna, vaccination, Dr. Shirley, and Friday October 9,
 * 2026 at 9:30 AM.
 */
async function reachReview() {
  await next();

  await userEvent.click(
    screen.getByRole("radio", { name: /Vaccination/ }),
  );

  await next();

  await userEvent.click(
    screen.getByRole("radio", { name: /Dr\. Shirley/ }),
  );

  await next();

  await userEvent.click(
    screen.getByRole("button", {
      name: "Friday, October 9, 2026",
    }),
  );

  await userEvent.click(
    await screen.findByRole("button", { name: /9:30 AM/ }, WAIT),
  );

  await next();
}

describe("BookingFlow", () => {
  it("starts with the pet and keeps Continue off until something is chosen", async () => {
    renderBookingFlow();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Who is the visit for?",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("radio", { name: /Luna/ }),
    ).toBeChecked();

    await next();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "What does Luna need?",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("button", { name: "Continue" })[0],
    ).toBeDisabled();
  });

  it("shows all branch services as available regardless of pet vaccine status", async () => {
    const pets: PetItem[] = [
      {
        ...PETS[0],
        vaccineStatus: "overdue",
      },
    ];

    renderBookingFlow({ pets });

    await next();

    // All services from the branch are available; none are disabled.
    const vaccinationOption = screen.getByRole("radio", { name: /Vaccination/ });
    expect(vaccinationOption).not.toBeDisabled();

    const consultationOption = screen.getByRole("radio", { name: /Consultation/ });
    expect(consultationOption).not.toBeDisabled();

    // No vaccine tip is shown because service options come from the backend,
    // not from a static list tied to pet vaccine status.
    expect(screen.queryByText("Tip: add both vaccines to one visit")).not.toBeInTheDocument();
  });

  it("starts with the service chosen when it comes from a service page", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();

    expect(
      screen.getByRole("radio", { name: /Vaccination/ }),
    ).toBeChecked();

    expect(
      screen.getAllByRole("button", { name: "Continue" })[0],
    ).toBeEnabled();
  });

  it("shows what is chosen in the summary card and goes back", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();
    await next();

    expect(screen.getByText("Not selected yet")).toBeInTheDocument();

    await userEvent.click(
      screen.getAllByRole("button", { name: "Back" })[0],
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "What does Luna need?",
      }),
    ).toBeInTheDocument();
  });

  it("shows the times of the day after a short loading state and holds Continue until one is picked", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();
    await next();

    await userEvent.click(
      screen.getByRole("radio", { name: /Dr\. Shirley/ }),
    );

    await next();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Friday, October 9, 2026",
      }),
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Finding available times",
    );

    expect(
      await screen.findByRole(
        "heading",
        { name: "Friday, October 9" },
        WAIT,
      ),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("button", { name: "Continue" })[0],
    ).toBeDisabled();
  });

  it("jumps to the first free time with the shortcut", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();
    await next();

    await userEvent.click(
      screen.getByRole("radio", { name: /Dr\. Shirley/ }),
    );

    await next();

    await userEvent.click(
      screen.getByRole("button", { name: /Next available/ }),
    );

    expect(
      await screen.findByRole(
        "button",
        { name: /^9:10 AM/ },
        WAIT,
      ),
    ).toHaveAttribute("aria-pressed", "true");

    expect(
      screen.getAllByRole("button", { name: "Continue" })[0],
    ).toBeEnabled();
  });

  it("reviews the visit and confirms it", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();
    await next();

    await userEvent.click(
      screen.getByRole("radio", { name: /Dr\. Shirley/ }),
    );

    await next();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Friday, October 9, 2026",
      }),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: /9:30 AM/ }, WAIT),
    );

    await next();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Review & confirm",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("9:30 AM has 2 of 5 places left"),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getAllByRole("button", {
        name: "Confirm appointment",
      })[0],
    );

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Request confirmed! See you Friday.",
      }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: "Go to my appointments" }),
    ).toHaveAttribute("href", "/app/appointments");

    expect(
      screen.getByRole("link", { name: "Add to calendar" }),
    ).toHaveAttribute("href", expect.stringContaining("text/calendar"));
  });

  it("offers nearby times when the chosen one was taken", async () => {
    const onConfirm = vi.fn().mockResolvedValue({
      ok: false,
      alternatives: [
        {
          time: "9:40 AM",
          left: 4,
          state: "open",
        },
      ],
    });

    renderBookingFlow({
      initialServiceId: "vaccinations",
      onConfirm,
    });

    await next();
    await next();

    await userEvent.click(
      screen.getByRole("radio", { name: /Dr\. Shirley/ }),
    );

    await next();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Friday, October 9, 2026",
      }),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: /9:30 AM/ }, WAIT),
    );

    await next();

    await userEvent.click(
      screen.getAllByRole("button", {
        name: "Confirm appointment",
      })[0],
    );

    expect(
      await screen.findByText("9:30 AM just filled up"),
    ).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: /9:40 AM/ }),
    );

    expect(
      screen.queryByText("9:30 AM just filled up"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("9:40 AM has 0 of 5 places left"),
    ).toBeInTheDocument();
  });

  it("starts again from the confirmation to book for another pet", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();
    await next();

    await userEvent.click(
      screen.getByRole("radio", { name: /Dr\. Shirley/ }),
    );

    await next();

    await userEvent.click(
      screen.getByRole("button", {
        name: "Friday, October 9, 2026",
      }),
    );

    await userEvent.click(
      await screen.findByRole("button", { name: /9:30 AM/ }, WAIT),
    );

    await next();

    await userEvent.click(
      screen.getAllByRole("button", {
        name: "Confirm appointment",
      })[0],
    );

    await userEvent.click(
      await screen.findByRole("button", {
        name: "Book for another pet",
      }),
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Who is the visit for?",
      }),
    ).toBeInTheDocument();
  });

  it("shows an empty state when the branch has no services", async () => {
    renderBookingFlow({ branchServices: [] });

    await next();

    expect(
      screen.getByText(
        /Esta sucursal no tiene servicios disponibles para reservar en línea/,
      ),
    ).toBeInTheDocument();

    expect(
      screen.getAllByRole("button", { name: "Continue" })[0],
    ).toBeDisabled();
  });

  it("shows an error state when services cannot be loaded", async () => {
    renderBookingFlow({
      branchServices: [],
      error: "No se pudieron cargar los servicios de la sucursal.",
    });

    expect(
      screen.getByText(
        /No se pudieron cargar los servicios de la sucursal/,
      ),
    ).toBeInTheDocument();
  });
});

describe("booking flow utils", () => {
  it("decides when a step can be left", () => {
    expect(canContinueFrom("pet", SELECTION)).toBe(true);

    expect(
      canContinueFrom("datetime", {
        ...SELECTION,
        time: "",
      }),
    ).toBe(false);

    expect(canContinueFrom("confirmed", SELECTION)).toBe(false);
  });

  it("moves between steps without leaving the list", () => {
    expect(stepAt("pet", -1)).toBe("pet");
    expect(stepAt("review", 1)).toBe("confirmed");
    expect(stepAt("confirmed", 1)).toBe("confirmed");
  });

  it("writes titles, summaries and the free change deadline", () => {
    expect(stepCopy("service", "Luna").title).toBe(
      "What does Luna need?",
    );

    expect(barSummaryLine(SELECTION, PETS)).toBe(
      "Vaccination · Luna · Dr. Shirley",
    );

    expect(confirmedTitle("2026-10-09")).toBe(
      "Request confirmed! See you Friday.",
    );

    expect(freeChangeDeadline("2026-10-09", "9:30 AM")).toBe(
      "Thu, Oct 8 at 9:30 AM",
    );
  });

  it("reaches the review with a helper", async () => {
    renderBookingFlow();

    await reachReview();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Review & confirm",
      }),
    ).toBeInTheDocument();
  });
});

describe("BookingFlow choices and notes", () => {
  it("lets the customer pick another pet", async () => {
    renderBookingFlow();

    await userEvent.click(
      screen.getByRole("radio", { name: /Milo/ }),
    );

    await next();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "What does Milo need?",
      }),
    ).toBeInTheDocument();
  });

  it("opens the add pet modal when the customer chooses to add a new pet", async () => {
    renderBookingFlow();

    await userEvent.click(
      screen.getByRole("radio", { name: /Add a new pet/ }),
    );

    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("takes notes and the WhatsApp choice on the review", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await reachReview();

    const notes = screen.getByLabelText(
      /Anything the vet should know/,
    );

    await userEvent.type(notes, "Leptospirosis too");

    expect(notes).toHaveValue("Leptospirosis too");

    const whatsapp = screen.getByRole("checkbox", {
      name: /WhatsApp/,
    });

    await userEvent.click(whatsapp);

    expect(whatsapp).not.toBeChecked();
  });

  it("offers another vet or any vet when the day is full", async () => {
    renderBookingFlow({ initialServiceId: "vaccinations" });

    await next();
    await next();

    await userEvent.click(
      screen.getByRole("radio", { name: /Dr\. Shirley/ }),
    );

    await next();

    await userEvent.click(
      screen.getByRole("button", {
        name: /October 13, 2026/,
      }),
    );

    await userEvent.click(
      await screen.findByRole(
        "button",
        { name: "Any available vet" },
        WAIT,
      ),
    );

    expect(
      screen.getAllByRole("button", { name: "Continue" })[0],
    ).toBeDisabled();

    await userEvent.click(
      screen.getByRole("button", { name: "Change vet" }),
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Choose a vet",
      }),
    ).toBeInTheDocument();
  });
});

describe("booking flow utils edge cases", () => {
  it("names a pet that is new or unknown", () => {
    expect(petName("new", PETS)).toBe("your pet");
    expect(petName("nobody", PETS)).toBe("Pet");
  });

  it("summarizes a booking without pet or vet", () => {
    const summary = bookingSummary(
      {
        ...EMPTY_SELECTION,
        petId: "new",
      },
      PETS,
    );

    expect(summary.pet).toEqual({
      title: "Pet",
      detail: "New pet",
    });

    expect(summary.vet).toEqual({
      title: "Vet",
      detail: "Not selected yet",
    });

    expect(summary.date).toBe("Pick a date");
  });

  it("builds the bar line and the calendar file without a service or a vet", () => {
    const selection = {
      ...EMPTY_SELECTION,
      petId: "new",
      serviceId: "vaccinations",
      serviceName: "Vaccination",
    };

    expect(barSummaryLine(selection, PETS)).toBe(
      "Vaccination · your pet",
    );

    expect(
      confirmedAppointment(
        {
          ...EMPTY_SELECTION,
          date: "2026-10-09",
          time: "9:30 AM",
        },
        PETS,
      ).service,
    ).toBe("");

    expect(
      decodeURIComponent(
        calendarFileHref(
          {
            ...EMPTY_SELECTION,
            date: "2026-10-09",
            time: "9:30 AM",
          },
          PETS,
        ),
      ),
    ).toContain("BEGIN:VCALENDAR");
  });
});

describe("booking flow small parts", () => {
  it("shows no shortcut for a vet without free times", () => {
    const { container } = render(
      <NextAvailableButton
        vetId="andreina"
        onPick={() => undefined}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});

describe("BookingFlow add pet integration", () => {
  it("creates a pet and selects it in the booking flow", async () => {
    const createdPet: PetItem = {
      id: "pet-uuid-123",
      name: "Toby",
      subject: "dog",
      summary: "Male dog",
      profileLine: "Dog",
      microchip: "",
      weight: "",
      weightDate: "",
      vet: "",
    };

    const onAddPet = vi.fn().mockResolvedValue({
      ok: true,
      data: createdPet,
    });

    renderBookingFlow({ onAddPet });

    await userEvent.click(
      screen.getByRole("radio", { name: /Add a new pet/ }),
    );

    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Name"), "Toby");
    await pickOption("Species", "Dog");

    await userEvent.click(
      screen.getByRole("button", { name: "Save pet" }),
    );

    expect(onAddPet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Toby",
        species: "dog",
      }),
    );

    await vi.waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(
      screen.getByRole("radio", { name: /Toby/ }),
    ).toBeChecked();
  });

  it("keeps the add pet modal open when the backend fails", async () => {
    const onAddPet = vi.fn().mockResolvedValue({
      ok: false,
      kind: "server",
      message: "Something went wrong on our side.",
    });

    renderBookingFlow({ onAddPet });

    await userEvent.click(
      screen.getByRole("radio", { name: /Add a new pet/ }),
    );

    expect(await screen.findByRole("dialog")).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText("Name"), "Toby");
    await pickOption("Species", "Dog");

    await userEvent.click(
      screen.getByRole("button", { name: "Save pet" }),
    );

    expect(
      await screen.findByText("Something went wrong on our side."),
    ).toBeInTheDocument();

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Toby");
  });
});
