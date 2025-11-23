import { API_BASE_URL } from "../constants";
import { Booking, Vehicle, Protection } from "../types";
import { logToTerminal } from "../utils/logger";

// ----------------------------
// RAW API TYPES
// ----------------------------
type RawBooking = {
  id: string;
  createdAt?: string;
  status: string;
  bookedCategory?: string;
  selectedVehicle?: any;
};

// Generic fetch wrapper
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  logToTerminal(`Fetching ${url}`, { options });

  try {
    const res = await fetch(url, options);

    if (!res.ok) {
      const errorMsg = `API Error ${res.status} at ${url}`;
      logToTerminal(errorMsg, {
        status: res.status,
        statusText: res.statusText,
      });
      throw new Error(errorMsg);
    }

    const data = await res.json();
    logToTerminal(`Fetch success ${url}`, data);
    return data;
  } catch (err) {
    const errorDetails =
      err instanceof Error
        ? { message: err.message, stack: err.stack, name: err.name }
        : err;
    logToTerminal(`Fetch failed for ${url}`, errorDetails);
    throw err;
  }
}

export const api = {
  // ----------------------------
  // CREATE BOOKING (mapped)
  // ----------------------------
  createBooking: async (): Promise<Booking> => {
    logToTerminal("Creating booking...");

    const { id } = await fetchJson<{ id: string }>(`${API_BASE_URL}/booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    const raw = await fetchJson<RawBooking>(`${API_BASE_URL}/booking/${id}`);

    // Normalize → frontend-safe Booking object
    const booking: Booking = {
      id: raw.id,
      customerName: "Guest",
      dates: {
        start: raw.createdAt ?? "",
        end: raw.createdAt ?? "",
      },
      location: "Online Check-in",
      status: raw.status === "completed" ? "completed" : "confirmed",
      basePrice: 0, // ⭐ Always defined, never NaN
    };

    return booking;
  },

  // ----------------------------
  // GET BOOKING (mapped)
  // ----------------------------
  getBooking: async (id: string): Promise<Booking> => {
    const raw = await fetchJson<RawBooking>(`${API_BASE_URL}/booking/${id}`);

    return {
      id: raw.id,
      customerName: "Guest",
      dates: {
        start: raw.createdAt ?? "",
        end: raw.createdAt ?? "",
      },
      location: "Online Check-in",
      status: raw.status === "completed" ? "completed" : "confirmed",
      basePrice: 0,
    };
  },

  // ----------------------------
  // GET VEHICLES
  // ----------------------------
  getVehicles: async (bookingId: string): Promise<Vehicle[]> => {
    const raw = await fetchJson<any>(
      `${API_BASE_URL}/booking/${bookingId}/vehicles`
    );

    const USD_TO_EUR = 0.87;

    return raw.deals.map((deal: any) => {
      const rawDisplay = deal?.pricing?.displayPrice;
      const rawTotal = deal?.pricing?.totalPrice;

      const displayAmountRaw = Number(rawDisplay?.amount);
      const totalAmountRaw = Number(rawTotal?.amount);

      const displayCurrency = rawDisplay?.currency ?? "EUR";

      // Convert from USD to EUR when needed
      const displayAmount =
        displayCurrency === "USD" && !isNaN(displayAmountRaw)
          ? Math.round((displayAmountRaw * USD_TO_EUR) * 100) / 100
          : displayAmountRaw;

      const totalAmount =
        rawTotal?.currency === "USD" && !isNaN(totalAmountRaw)
          ? Math.round((totalAmountRaw * USD_TO_EUR) * 100) / 100
          : totalAmountRaw;

      return {
        id: deal.vehicle.id,
        name: `${deal.vehicle.brand} ${deal.vehicle.model}`,
        category: deal.vehicle.groupType,
        // normalize fuel type from possible raw fields
        fuelType:
          deal.vehicle.fuelType ??
          (deal.vehicle.fuel && typeof deal.vehicle.fuel === "string"
            ? deal.vehicle.fuel
            : deal.vehicle.fuel?.type) ??
          undefined,
        price: isNaN(displayAmount) ? 0 : displayAmount, // ⭐ NEVER NaN
        imageUrl: deal.vehicle.images?.[0] ?? "",
        features: deal.vehicle.attributes?.map((a: any) => a.value) ?? [],
        transmission: deal.vehicle.transmissionType,
        seats: deal.vehicle.passengersCount,
        bags: deal.vehicle.bagsCount,
        attributes: deal.vehicle.attributes,
        isNewCar: deal.vehicle.isNewCar,
        // include normalized pricing (in EUR when converted)
        pricing: {
          displayPrice: {
            amount: isNaN(displayAmount) ? 0 : displayAmount,
            currency: displayCurrency === "USD" ? "EUR" : displayCurrency,
            suffix: rawDisplay?.suffix ?? "",
          },
          totalPrice: {
            amount: isNaN(totalAmount) ? 0 : totalAmount,
            currency: rawTotal?.currency === "USD" ? "EUR" : rawTotal?.currency,
          },
        },
      };
    });
  },

  // ----------------------------
  // GET PROTECTIONS
  // ----------------------------
  getProtections: async (bookingId: string): Promise<Protection[]> => {
    const response = await fetchJson<{ protectionPackages: any }>(
      `${API_BASE_URL}/booking/${bookingId}/protections`
    );

    const packages = Array.isArray(response.protectionPackages)
      ? response.protectionPackages
      : [response.protectionPackages];

    return packages.map((pkg: any) => ({
      id: pkg.id,
      name: pkg.name,
      price: Number(pkg.price?.displayPrice?.amount) || 0,
      description: pkg.includes?.[0]?.description || pkg.description || "",
      coverageLevel:
        pkg.ratingStars >= 3
          ? "premium"
          : pkg.ratingStars === 2
          ? "medium"
          : "basic",
      ratingStars: pkg.ratingStars,
      includes: pkg.includes,
      excludes: pkg.excludes,
      pricing: pkg.price,
    }));
  },

  // ----------------------------
  // ASSIGN VEHICLE
  // ----------------------------
  assignVehicle: async (
    bookingId: string,
    vehicleId: string
  ): Promise<void> => {
    logToTerminal(`Assigning vehicle ${vehicleId} → booking ${bookingId}`);

    await fetchJson(
      `${API_BASE_URL}/booking/${bookingId}/vehicles/${vehicleId}`,
      { method: "POST" }
    );
  },

  // ----------------------------
  // ASSIGN PROTECTION
  // ----------------------------
  assignProtection: async (
    bookingId: string,
    protectionId: string
  ): Promise<void> => {
    logToTerminal(
      `Assigning protection ${protectionId} → booking ${bookingId}`
    );

    await fetchJson(
      `${API_BASE_URL}/booking/${bookingId}/protections/${protectionId}`,
      { method: "POST" }
    );
  },

  // ----------------------------
  // COMPLETE BOOKING
  // ----------------------------
  completeBooking: async (bookingId: string): Promise<void> => {
    logToTerminal(`Completing booking ${bookingId}`);

    await fetchJson(`${API_BASE_URL}/booking/${bookingId}/complete`, {
      method: "POST",
    });
  },

  // ----------------------------
  // CAR CONTROLS
  // ----------------------------
  carLock: async () =>
    fetchJson(`${API_BASE_URL}/car/lock`, { method: "POST" }),

  carUnlock: async () =>
    fetchJson(`${API_BASE_URL}/car/unlock`, { method: "POST" }),

  carBlink: async () =>
    fetchJson(`${API_BASE_URL}/car/blink`, { method: "POST" }),
};
