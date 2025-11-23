import React, { useState } from "react";
import { useBooking } from "../context/BookingContext";
import { api } from "../services/api";

export const SummaryPaymentStep: React.FC = () => {
  const {
    booking,
    selectedVehicle,
    selectedProtection,
    selectedAddons,
    nextStep,
    customerContext,
  } = useBooking();
  const [processing, setProcessing] = useState(false);

  // Calculate Total
  const days = customerContext.duration || 3;
  const baseTotal = booking ? booking.basePrice : 0;
  const vehicleUpgrade = (selectedVehicle?.price || 0) * days;
  const protectionTotal = (selectedProtection?.price || 0) * days;
  const addonsTotal = selectedAddons.reduce((acc, curr) => acc + curr.price, 0);
  const grandTotal = baseTotal + vehicleUpgrade + protectionTotal + addonsTotal;

  const handlePay = async () => {
    if (!booking) return;
    setProcessing(true);
    await api.completeBooking(booking.id);
    setProcessing(false);
    nextStep();
  };

  return (
    <div className="animate-fade-in pb-24">
      <h2 className="text-2xl font-extrabold text-sixt-black mb-6">
        Summary & Payment
      </h2>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden mb-6">
        <div className="p-6 border-b border-gray-100">
          <h3 className="text-sm text-gray-500 uppercase font-bold tracking-wide mb-4">
            Vehicle
          </h3>
          <div className="flex gap-4">
            <img
              src={selectedVehicle?.imageUrl}
              alt="Car"
              className="w-24 h-16 object-cover rounded-lg bg-gray-100"
            />
            <div>
              <p className="font-bold text-lg">{selectedVehicle?.name}</p>
              <p className="text-sm text-gray-500">
                {selectedVehicle?.category}
              </p>
            </div>
          </div>
        </div>
        <div className="p-6 space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Vehicle Total (x{days} days)</span>
            <span className="font-medium">
              €{(baseTotal + vehicleUpgrade).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">
              Protection: {selectedProtection?.name}
            </span>
            <span className="font-medium">€{protectionTotal.toFixed(2)}</span>
          </div>
          {selectedAddons.map((a) => (
            <div key={a.id} className="flex justify-between text-sm">
              <span className="text-gray-600">{a.name}</span>
              <span className="font-medium">€{a.price.toFixed(2)}</span>
            </div>
          ))}
          <div className="pt-4 mt-4 border-t border-gray-100 flex justify-between items-center">
            <span className="font-bold text-xl">Total</span>
            <span className="font-bold text-2xl text-sixt-orange">
              €{grandTotal.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Mock Payment Method */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-8 bg-blue-900 rounded text-white font-bold text-xs flex items-center justify-center italic">
            VISA
          </div>
          <div className="flex-1">
            <p className="font-bold text-sm">Visa ending in 4242</p>
            <p className="text-xs text-gray-400">Exp 12/26</p>
          </div>
          <i className="fa-solid fa-check-circle text-sixt-orange"></i>
        </div>
      </div>

      <button
        onClick={handlePay}
        disabled={processing}
        className="w-full py-4 bg-sixt-orange text-white font-bold rounded-xl shadow-lg hover:bg-orange-600 transition-all flex justify-center items-center gap-2"
      >
        {processing ? (
          <i className="fa-solid fa-spinner fa-spin"></i>
        ) : (
          "Confirm & Pay"
        )}
      </button>
    </div>
  );
};
