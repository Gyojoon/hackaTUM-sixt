import { API_BASE_URL } from "../constants";
import { Booking, Vehicle, Protection, Addon } from "../types";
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

    return raw.deals.map((deal: any) => {
      const rawPrice = deal?.pricing?.displayPrice?.amount;
      const price = Number(rawPrice);

      return {
        id: deal.vehicle.id,
        name: `${deal.vehicle.brand} ${deal.vehicle.model}`,
        category: deal.vehicle.groupType,
        price: isNaN(price) ? 0 : price, // ⭐ NEVER NaN
        imageUrl: deal.vehicle.images?.[0] ?? "",
        features: deal.vehicle.attributes?.map((a: any) => a.value) ?? [],
        transmission: deal.vehicle.transmissionType,
        seats: deal.vehicle.passengersCount,
        bags: deal.vehicle.bagsCount,
        attributes: deal.vehicle.attributes,
        isNewCar: deal.vehicle.isNewCar,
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
  // GET ADDONS
  // ----------------------------
  getAddons: async (bookingId: string): Promise<Addon[]> => {
    const raw = await fetchJson<any>(
      `${API_BASE_URL}/booking/${bookingId}/addons`
    );

    // Normalize Sixt add-ons
    return raw.addons.flatMap((group: any) =>
      group.options.map((o: any) => ({
        id: o.chargeDetail.id,
        name: o.chargeDetail.title,
        price: Number(o.additionalInfo?.price?.displayPrice?.amount) || 0,
        description: o.chargeDetail.description,
      }))
    );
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
