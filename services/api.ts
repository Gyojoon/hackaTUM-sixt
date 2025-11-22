import { API_BASE_URL } from "../constants";
import { Booking, Vehicle, Protection, Addon } from "../types";
import { logToTerminal } from "../utils/logger";

// Helper for fetch handling
async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  logToTerminal(`Fetching ${url}`, { options });
  const res = await fetch(url, options);
  if (!res.ok) {
    // Fallback for demo if API is unreachable/cors issues during Hackathon simulation
    const errorMsg = `API Error ${res.status} at ${url}`;
    logToTerminal(errorMsg, { status: res.status, statusText: res.statusText });
    console.warn(`${errorMsg}. Using mock data if available.`);
    throw new Error(`API Error: ${res.statusText}`);
  }
  const data = await res.json();
  logToTerminal(`Fetch success ${url}`, data);
  return data;
}

// MOCK DATA GENERATORS (Fallbacks for stability during demo)
const MOCK_VEHICLES: Vehicle[] = [
  {
    id: "v1",
    name: "BMW 3 Series Touring",
    category: "Premium Estate",
    price: 0,
    imageUrl: "https://picsum.photos/400/250?random=1",
    features: ["GPS", "Bluetooth", "Leather"],
    transmission: "automatic",
    seats: 5,
    bags: 4,
  },
  {
    id: "v2",
    name: "Audi Q5",
    category: "SUV",
    price: 15,
    imageUrl: "https://picsum.photos/400/250?random=2",
    features: ["4WD", "Panorama Roof"],
    transmission: "automatic",
    seats: 5,
    bags: 5,
  },
  {
    id: "v3",
    name: "Mercedes-Benz C-Class",
    category: "Luxury Sedan",
    price: 25,
    imageUrl: "https://picsum.photos/400/250?random=3",
    features: ["Heated Seats", "Burmester Sound"],
    transmission: "automatic",
    seats: 5,
    bags: 3,
  },
  {
    id: "v4",
    name: "Ford Transit Custom",
    category: "Van",
    price: 10,
    imageUrl: "https://picsum.photos/400/250?random=4",
    features: ["9 Seats", "Spacious"],
    transmission: "manual",
    seats: 9,
    bags: 8,
  },
];

const MOCK_PROTECTIONS: Protection[] = [
  {
    id: "p1",
    name: "Basic Cover",
    price: 0,
    description: "Third party liability only. High excess.",
    coverageLevel: "basic",
  },
  {
    id: "p2",
    name: "Smart Cover",
    price: 12,
    description: "Reduced excess to €500. Includes glass & tires.",
    coverageLevel: "medium",
  },
  {
    id: "p3",
    name: "Premium Protection",
    price: 24,
    description: "€0 excess. Full peace of mind.",
    coverageLevel: "premium",
  },
];

const MOCK_ADDONS: Addon[] = [
  {
    id: "a1",
    name: "Additional Driver",
    price: 8,
    description: "Share the driving.",
  },
  {
    id: "a2",
    name: "Baby Seat (0-13kg)",
    price: 10,
    description: "Safety for the little one.",
  },
  {
    id: "a3",
    name: "GPS Navigation",
    price: 5,
    description: "Guaranteed satellite navigation.",
  },
  {
    id: "a4",
    name: "Ski Rack",
    price: 15,
    description: "Secure storage for winter sports.",
  },
];

export const api = {
  createBooking: async (): Promise<Booking> => {
    logToTerminal("Creating booking...");
    // In real app: POST /api/booking. Here we return a mock.
    return new Promise((resolve) =>
      setTimeout(() => {
        const booking = {
          id: `B-${Math.floor(Math.random() * 100000)}`,
          customerName: "Max Mustermann",
          dates: { start: "2023-11-20", end: "2023-11-23" },
          location: "Munich Airport",
          status: "draft" as const,
          basePrice: 120,
        };
        logToTerminal("Booking created", booking);
        resolve(booking);
      }, 800)
    );
  },

  getBooking: async (id: string): Promise<Booking> => {
    try {
      return await fetchJson<Booking>(`${API_BASE_URL}/booking/${id}`);
    } catch (e) {
      return {
        id,
        customerName: "Jane Doe",
        dates: { start: "2025-05-10", end: "2025-05-15" },
        location: "Munich Innovation Campus",
        status: "draft",
        basePrice: 240,
      };
    }
  },

  getVehicles: async (bookingId: string): Promise<Vehicle[]> => {
    try {
      return await fetchJson<Vehicle[]>(
        `${API_BASE_URL}/booking/${bookingId}/vehicles`
      );
    } catch (e) {
      return MOCK_VEHICLES;
    }
  },

  getProtections: async (bookingId: string): Promise<Protection[]> => {
    try {
      return await fetchJson<Protection[]>(
        `${API_BASE_URL}/booking/${bookingId}/protections`
      );
    } catch (e) {
      return MOCK_PROTECTIONS;
    }
  },

  getAddons: async (bookingId: string): Promise<Addon[]> => {
    try {
      return await fetchJson<Addon[]>(
        `${API_BASE_URL}/booking/${bookingId}/addons`
      );
    } catch (e) {
      return MOCK_ADDONS;
    }
  },

  assignVehicle: async (
    bookingId: string,
    vehicleId: string
  ): Promise<void> => {
    logToTerminal(`Assigning vehicle ${vehicleId} to booking ${bookingId}`);
    // POST /api/booking/<ID>/vehicles/<VID>
    await new Promise((resolve) => setTimeout(resolve, 500));
  },

  assignProtection: async (
    bookingId: string,
    protectionId: string
  ): Promise<void> => {
    logToTerminal(
      `Assigning protection ${protectionId} to booking ${bookingId}`
    );
    await new Promise((resolve) => setTimeout(resolve, 300));
  },

  completeBooking: async (bookingId: string): Promise<void> => {
    logToTerminal(`Completing booking ${bookingId}`);
    await new Promise((resolve) => setTimeout(resolve, 1500));
  },

  // Car Controls
  carLock: async (): Promise<void> => {
    logToTerminal("Locking car...");
    await new Promise((resolve) => setTimeout(resolve, 800));
  },
  carUnlock: async (): Promise<void> => {
    logToTerminal("Unlocking car...");
    await new Promise((resolve) => setTimeout(resolve, 800));
  },
  carBlink: async (): Promise<void> => {
    logToTerminal("Blinking car lights...");
    await new Promise((resolve) => setTimeout(resolve, 800));
  },
};
