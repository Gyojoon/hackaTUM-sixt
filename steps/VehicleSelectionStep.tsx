import React, { useEffect, useState } from "react";
import { useBooking } from "../context/BookingContext";
import { api } from "../services/api";
import { geminiService } from "../services/geminiService";
import { Vehicle, Recommendation } from "../types";

export const VehicleSelectionStep: React.FC = () => {
  const { booking, customerContext, setBooking, setSelectedVehicle, nextStep, prevStep } =
    useBooking();
  const [recommendations, setRecommendations] = useState<
    Recommendation<Vehicle>[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAndRecommend = async () => {
      if (!booking) return;
      const vehicles = await api.getVehicles(booking.id);
      const recs = await geminiService.recommendVehicles(
        customerContext,
        vehicles
      );
      setRecommendations(recs);
      setLoading(false);
    };
    fetchAndRecommend();
  }, [booking, customerContext]);

  const handleSelect = async (vehicle: Vehicle) => {
    if (!booking) return;
    await api.assignVehicle(booking.id, vehicle.id);
    // Update local booking price with upgrade cost if any (simplified)
    setBooking({ ...booking, basePrice: booking.basePrice + vehicle.price });
    setSelectedVehicle(vehicle);
    nextStep();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <i className="fa-solid fa-circle-notch fa-spin text-4xl text-sixt-orange mb-4"></i>
        <p className="text-gray-500 font-medium">
          AI is analyzing the fleet for your trip...
        </p>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-4">
        <button
          onClick={() => prevStep()}
          className="text-sm text-sixt-black/70 hover:text-sixt-black flex items-center gap-2"
        >
          <i className="fa-solid fa-arrow-left"></i>
          Back
        </button>
      </div>

      <h2 className="text-2xl font-extrabold text-sixt-black mb-6">
        Choose Your Vehicle
      </h2>

      <div className="grid gap-6">
        {recommendations.map((rec, index) => (
          <div
            key={rec.item.id}
            onClick={() => handleSelect(rec.item)}
            className={`relative bg-white rounded-2xl overflow-hidden transition-all cursor-pointer hover:shadow-xl border-2 group ${
              index === 0
                ? "border-sixt-orange ring-4 ring-orange-50"
                : "border-transparent hover:border-gray-200 shadow-md"
            }`}
          >
            {index === 0 && (
              <div className="absolute top-0 right-0 bg-sixt-orange text-white text-xs font-bold px-3 py-1 rounded-bl-xl z-10">
                <i className="fa-solid fa-star mr-1"></i> TOP PICK
              </div>
            )}

            <div className="flex flex-col sm:flex-row">
              <div className="w-full sm:w-1/2 h-48 sm:h-auto relative overflow-hidden bg-gray-100">
                <img
                  src={rec.item.imageUrl}
                  alt={rec.item.name}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <div className="p-5 flex flex-col justify-between flex-1">
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-xl text-sixt-black">
                        {rec.item.name}
                      </h3>
                      <p className="text-sm text-gray-500 mb-2">
                        {rec.item.category}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block font-bold text-lg text-sixt-orange">
                        {rec.item.price > 0
                          ? `+€${rec.item.price}`
                          : "Included"}
                      </span>
                      <span className="text-xs text-gray-400">per day</span>
                    </div>
                  </div>

                  {/* AI Reasoning Bubble */}
                  <div className="bg-orange-50 border border-orange-100 rounded-lg p-2 mb-3 flex gap-2 items-start">
                    <i className="fa-solid fa-robot text-sixt-orange mt-1 text-xs"></i>
                    <p className="text-xs text-gray-700 italic">
                      "{rec.reasoning}"
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs text-gray-600 mb-4">
                    {rec.item.attributes.slice(0, 3).map((attr) => (
                      <span
                        key={attr.key}
                        className="bg-gray-100 px-2 py-1 rounded-md flex items-center gap-1"
                      >
                        {attr.iconUrl && (
                          <img src={attr.iconUrl} className="w-3 h-3" alt="" />
                        )}
                        {attr.value}
                      </span>
                    ))}
                    {rec.item.isNewCar && (
                      <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md font-bold">
                        NEW
                      </span>
                    )}
                  </div>
                </div>

                <button className="w-full py-2 bg-sixt-black text-white text-sm font-bold rounded-lg group-hover:bg-sixt-orange transition-colors">
                  Select Vehicle
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
