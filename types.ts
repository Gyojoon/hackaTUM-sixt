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
  price: number;
  imageUrl: string;
  features: string[];
  transmission: "manual" | "automatic";
  seats: number;
  bags: number;
  brand?: string;
  model?: string;
  groupType?: string;
  fuelType?: string;
  isNewCar?: boolean;
  isRecommended?: boolean;
  isExcitingDiscount?: boolean;
  attributes?: {
    key: string;
    title: string;
    value: string;
    iconUrl?: string;
  }[];
  upsellReasons?: {
    title: string;
    description: string;
  }[];
  pricing?: {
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
  ratingStars?: number;
  includes?: {
    id: string;
    title: string;
    description: string;
  }[];
  excludes?: {
    id: string;
    title: string;
    description: string;
  }[];
  pricing?: {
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

export interface CustomerContext {
  tripType: string;
  passengers: number;
  luggage: string;
  drivingComfort: string;
  budgetFocus: boolean;
  priceRange?: number; // Total budget for entire rental
  duration: number;
  additionalNotes?: string;
}

export interface Recommendation<T> {
  item: T;
  reasoning: string;
  score: number;
  breakdown?: Record<string, number>;
}

export enum CheckoutStep {
  FIND_BOOKING = 0,
  CONTEXT_GATHERING = 1,
  LICENSE_CHECK = 2,
  VEHICLE_SELECTION = 3,
  PROTECTION_UPSELL = 4,
  PAYMENT = 5,
  HANDOVER = 6,
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}
