import React, { useEffect, useState } from "react";
import { useBooking } from "../context/BookingContext";
import { api } from "../services/api";
import { geminiService } from "../services/geminiService";
import { Addon, Recommendation } from "../types";

export const AddonStep: React.FC = () => {
  const { booking, customerContext, selectedAddons, toggleAddon, nextStep } =
    useBooking();
  const [recommendations, setRecommendations] = useState<
    Recommendation<Addon>[]
  >([]);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const fetchAddons = async () => {
      if (!booking) return;
      const addons = await api.getAddons(booking.id);
      const recs = await geminiService.recommendAddons(customerContext, addons);
      setRecommendations(recs);
    };
    fetchAddons();
  }, [booking, customerContext]);

  const handleContinue = async () => {
    if (!booking) return;
    setProcessing(true);
    try {
      // Note: The API does not support assigning addons via a specific endpoint.
      // We assume they are handled client-side or via a different mechanism not specified in the schema.
      // For now, we just proceed to the next step.
      nextStep();
    } catch (error) {
      console.error("Failed to process addons", error);
      nextStep();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animate-fade-in pb-20">
      <div className="flex justify-between items-end mb-6">
        <div>
          <h2 className="text-2xl font-extrabold text-sixt-black">
            Enhance Your Trip
          </h2>
          <p className="text-gray-500">
            Curated extras for your {customerContext.tripType} trip.
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {recommendations.map((rec) => {
          const isSelected = selectedAddons.some((a) => a.id === rec.item.id);
          return (
            <div
              key={rec.item.id}
              onClick={() => toggleAddon(rec.item)}
              className={`flex items-center justify-between p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                isSelected
                  ? "border-sixt-orange bg-orange-50"
                  : "border-gray-100 bg-white hover:border-gray-200"
              }`}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`w-6 h-6 rounded border flex items-center justify-center ${
                    isSelected
                      ? "bg-sixt-orange border-sixt-orange"
                      : "border-gray-300"
                  }`}
                >
                  {isSelected && (
                    <i className="fa-solid fa-check text-white text-xs"></i>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-sixt-black">{rec.item.name}</h3>
                  <p className="text-sm text-gray-500">
                    {rec.item.description}
                  </p>
                  {rec.score > 70 && (
                    <span className="text-xs text-sixt-orange font-medium mt-1 inline-block">
                      <i className="fa-solid fa-sparkles mr-1"></i> Recommended
                      for you
                    </span>
                  )}
                </div>
              </div>
              <div className="font-bold text-lg">€{rec.item.price}</div>
            </div>
          );
        })}
      </div>

      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-200 z-30">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={handleContinue}
            disabled={processing}
            className="w-full py-4 bg-sixt-black text-white font-bold rounded-xl hover:bg-gray-800 transition-colors flex justify-between px-6 disabled:opacity-70"
          >
            {processing ? (
              <span className="w-full text-center">
                <i className="fa-solid fa-circle-notch fa-spin"></i> Saving...
              </span>
            ) : (
              <>
                <span>Continue to Payment</span>
                <span>{selectedAddons.length} Added</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
