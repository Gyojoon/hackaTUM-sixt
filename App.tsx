import React from 'react';
import { BookingProvider, useBooking } from './context/BookingContext';
import { StepIndicator } from './components/StepIndicator';
import { ChatAssistant } from './components/ChatAssistant';
import { CheckoutStep } from './types';

// Steps
import { FindBookingStep } from './steps/FindBookingStep';
import { ContextStep } from './steps/ContextStep';
import { LicenseStep } from './steps/LicenseStep';
import { VehicleSelectionStep } from './steps/VehicleSelectionStep';
import { ProtectionStep } from './steps/ProtectionStep';
import { AddonStep } from './steps/AddonStep';
import { SummaryPaymentStep } from './steps/SummaryPaymentStep';
import { HandoverStep } from './steps/HandoverStep';

const CheckoutFlow = () => {
  const { currentStep } = useBooking();

  const renderStep = () => {
    switch (currentStep) {
      case CheckoutStep.FIND_BOOKING: return <FindBookingStep />;
      case CheckoutStep.CONTEXT_GATHERING: return <ContextStep />;
      case CheckoutStep.LICENSE_CHECK: return <LicenseStep />;
      case CheckoutStep.VEHICLE_SELECTION: return <VehicleSelectionStep />;
      case CheckoutStep.PROTECTION_UPSELL: return <ProtectionStep />;
      case CheckoutStep.ADDONS_UPSELL: return <AddonStep />;
      case CheckoutStep.PAYMENT: return <SummaryPaymentStep />;
      case CheckoutStep.HANDOVER: return <HandoverStep />;
      default: return <FindBookingStep />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <StepIndicator currentStep={currentStep} />
      <main className="max-w-3xl mx-auto px-4 pt-8 animate-fade-in">
        {renderStep()}
      </main>
      <ChatAssistant />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <BookingProvider>
      <CheckoutFlow />
    </BookingProvider>
  );
};

export default App;
