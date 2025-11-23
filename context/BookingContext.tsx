import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  PropsWithChildren,
} from "react";
import {
  Booking,
  CustomerContext,
  Vehicle,
  Protection,
  Addon,
  CheckoutStep,
} from "../types";

interface BookingContextType {
  booking: Booking | null;
  setBooking: (b: Booking | null) => void;
  customerContext: CustomerContext;
  setCustomerContext: (c: CustomerContext) => void;
  selectedVehicle: Vehicle | null;
  setSelectedVehicle: (v: Vehicle | null) => void;
  selectedProtection: Protection | null;
  setSelectedProtection: (p: Protection | null) => void;
  selectedAddons: Addon[];
  toggleAddon: (a: Addon) => void;
  currentStep: CheckoutStep;
  setCurrentStep: (s: CheckoutStep) => void;
  nextStep: () => void;
  prevStep: () => void;
}

const defaultContext: CustomerContext = {
  tripType: "",
  passengers: 1,
  luggage: "",
  drivingComfort: "",
  budgetFocus: false,
  duration: 3,
};

const BookingContext = createContext<BookingContextType | undefined>(undefined);

export const BookingProvider: React.FC<PropsWithChildren<{}>> = ({
  children,
}) => {
  const [booking, setBooking] = useState<Booking | null>(null);
  const [customerContext, setCustomerContext] =
    useState<CustomerContext>(defaultContext);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [selectedProtection, setSelectedProtection] =
    useState<Protection | null>(null);
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [currentStep, setCurrentStep] = useState<CheckoutStep>(
    CheckoutStep.FIND_BOOKING
  );

  const toggleAddon = (addon: Addon) => {
    setSelectedAddons((prev) => {
      const exists = prev.find((a) => a.id === addon.id);
      if (exists) {
        return prev.filter((a) => a.id !== addon.id);
      }
      return [...prev, addon];
    });
  };

  const nextStep = () => {
    setCurrentStep(Math.min(currentStep + 1, CheckoutStep.HANDOVER));
  };

  const prevStep = () => {
    setCurrentStep(Math.max(currentStep - 1, CheckoutStep.FIND_BOOKING));
  };

  return (
    <BookingContext.Provider
      value={{
        booking,
        setBooking,
        customerContext,
        setCustomerContext,
        selectedVehicle,
        setSelectedVehicle,
        selectedProtection,
        setSelectedProtection,
        selectedAddons,
        toggleAddon,
        currentStep,
        setCurrentStep,
        nextStep,
        prevStep,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
};

export const useBooking = () => {
  const context = useContext(BookingContext);
  if (!context)
    throw new Error("useBooking must be used within BookingProvider");
  return context;
};
