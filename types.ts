export interface Booking {
  id: string;
  customerName: string;
  dates: {
    start: string;
    end: string;
  };
  location: string;
  status: "confirmed" | "draft" | "completed";
  basePrice: number;
}

export interface Vehicle {
  id: string;
  name: string;
  category: string;
  price: number; // Per day upgrade cost or total
  imageUrl: string;
  features: string[];
  transmission: "manual" | "automatic";
  seats: number;
  bags: number;
  // New fields from API
  brand: string;
  model: string;
  groupType: string;
  fuelType: string;
  isNewCar: boolean;
  isRecommended: boolean;
  isExcitingDiscount: boolean;
  attributes: {
    key: string;
    title: string;
    value: string;
    iconUrl?: string;
  }[];
  upsellReasons: {
    title: string;
    description: string;
  }[];
  pricing: {
    displayPrice: {
      amount: number;
      currency: string;
      suffix: string;
    };
    totalPrice: {
      amount: number;
      currency: string;
    };
  };
}

export interface Protection {
  id: string;
  name: string;
  price: number;
  description: string;
  coverageLevel: "basic" | "medium" | "premium";
  // New fields from API
  ratingStars: number;
  includes: {
    id: string;
    title: string;
    description: string;
  }[];
  excludes: {
    id: string;
    title: string;
    description: string;
  }[];
  pricing: {
    displayPrice: {
      amount: number;
      currency: string;
      suffix: string;
    };
    totalPrice: {
      amount: number;
      currency: string;
    };
  };
}

export interface Addon {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface CustomerContext {
  tripType: string; // e.g., 'business', 'leisure', 'skiing'
  passengers: number;
  luggage: string; // e.g., 'light', 'heavy', 'sports gear'
  drivingComfort: string; // e.g., 'relaxed', 'sporty'
  budgetFocus: boolean;
  duration: number;
}

export interface Recommendation<T> {
  item: T;
  reasoning: string;
  score: number; // 0-100 relevance
}

export enum CheckoutStep {
  FIND_BOOKING = 0,
  CONTEXT_GATHERING = 1,
  LICENSE_CHECK = 2,
  VEHICLE_SELECTION = 3,
  PROTECTION_UPSELL = 4,
  ADDONS_UPSELL = 5,
  PAYMENT = 6,
  HANDOVER = 7,
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}
