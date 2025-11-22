import { API_BASE_URL } from "../constants";
import { Booking, Vehicle, Protection, Addon } from "../types";
import { logToTerminal } from "../utils/logger";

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
  // REAL booking creation
  createBooking: async (): Promise<Booking> => {
    logToTerminal("Creating booking...");

    const { id } = await fetchJson<{ id: string }>(`${API_BASE_URL}/booking`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    // Use the ID to get the full booking details
    return await fetchJson<Booking>(`${API_BASE_URL}/booking/${id}`);
  },

  // REAL booking fetch
  getBooking: async (id: string): Promise<Booking> => {
    return await fetchJson<Booking>(`${API_BASE_URL}/booking/${id}`);
  },

  // REAL vehicles (NO mock fallback!)
  getVehicles: async (bookingId: string): Promise<Vehicle[]> => {
    const response = await fetchJson<{ deals: any[] }>(
      `${API_BASE_URL}/booking/${bookingId}/vehicles`
    );

    return response.deals.map((deal: any) => ({
      id: deal.vehicle.id,
      name: `${deal.vehicle.brand} ${deal.vehicle.model}`,
      category: deal.vehicle.acrissCode,
      price: deal.pricing.displayPrice.amount,
      imageUrl: deal.vehicle.images[0],
      features: deal.vehicle.attributes.map((attr: any) => attr.value),
      transmission: deal.vehicle.transmissionType.toLowerCase(),
      seats: deal.vehicle.passengersCount,
      bags: deal.vehicle.bagsCount,
      brand: deal.vehicle.brand,
      model: deal.vehicle.model,
      groupType: deal.vehicle.groupType,
      fuelType: deal.vehicle.fuelType,
      isNewCar: deal.vehicle.isNewCar,
      isRecommended: deal.vehicle.isRecommended,
      isExcitingDiscount: deal.vehicle.isExcitingDiscount,
      attributes: deal.vehicle.attributes,
      upsellReasons: deal.vehicle.upsellReasons,
      pricing: deal.pricing,
    }));
  },

  // REAL protections
  getProtections: async (bookingId: string): Promise<Protection[]> => {
    const response = await fetchJson<{ protectionPackages: any[] }>(
      `${API_BASE_URL}/booking/${bookingId}/protections`
    );

    return response.protectionPackages.map((pkg: any) => ({
      id: pkg.id,
      name: pkg.name,
      price: pkg.price.displayPrice.amount,
      description: pkg.includes[0]?.description || "", // Fallback description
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

  // REAL addons
  getAddons: async (bookingId: string): Promise<Addon[]> => {
    return await fetchJson<Addon[]>(
      `${API_BASE_URL}/booking/${bookingId}/addons`
    );
  },

  // REAL assign vehicle
  assignVehicle: async (
    bookingId: string,
    vehicleId: string
  ): Promise<void> => {
    logToTerminal(`Assigning vehicle ${vehicleId} to booking ${bookingId}`);

    await fetchJson(
      `${API_BASE_URL}/booking/${bookingId}/vehicles/${vehicleId}`,
      { method: "POST" }
    );
  },

  // REAL assign protection
  assignProtection: async (
    bookingId: string,
    protectionId: string
  ): Promise<void> => {
    logToTerminal(
      `Assigning protection ${protectionId} to booking ${bookingId}`
    );

    await fetchJson(
      `${API_BASE_URL}/booking/${bookingId}/protections/${protectionId}`,
      { method: "POST" }
    );
  },

  // REAL booking completion
  completeBooking: async (bookingId: string): Promise<void> => {
    logToTerminal(`Completing booking ${bookingId}`);

    await fetchJson(`${API_BASE_URL}/booking/${bookingId}/complete`, {
      method: "POST",
    });
  },

  // REAL car controls
  carLock: async (): Promise<void> => {
    await fetchJson(`${API_BASE_URL}/car/lock`, { method: "POST" });
  },
  carUnlock: async (): Promise<void> => {
    await fetchJson(`${API_BASE_URL}/car/unlock`, { method: "POST" });
  },
  carBlink: async (): Promise<void> => {
    await fetchJson(`${API_BASE_URL}/car/blink`, { method: "POST" });
  },
};
