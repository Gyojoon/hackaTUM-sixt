import React, { useState } from "react";
import { useBooking } from "../context/BookingContext";
import { CustomerContext } from "../types";

export const ContextStep: React.FC = () => {
  const { customerContext, setCustomerContext, nextStep, prevStep } =
    useBooking();
  const [localContext, setLocalContext] =
    useState<CustomerContext>(customerContext);

  const handleNext = () => {
    setCustomerContext(localContext);
    nextStep();
  };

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

      <h2 className="text-2xl font-extrabold text-sixt-black mb-2">
        Help us personalize your ride
      </h2>
      <p className="text-gray-500 mb-8">
        Our AI uses these details to find the perfect match for your trip.
      </p>

      <div className="space-y-6">
        {/* Trip Type */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-suitcase text-sixt-orange"></i> What is
            the purpose of your trip?
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {["Business", "Leisure", "Family Trip", "Moving"].map((type) => (
              <button
                key={type}
                onClick={() =>
                  setLocalContext({ ...localContext, tripType: type })
                }
                className={`py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  localContext.tripType === type
                    ? "bg-sixt-black text-white ring-2 ring-offset-2 ring-sixt-black"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Passengers */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-users text-sixt-orange"></i> Who is
            traveling?
          </h3>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="1"
              max="9"
              value={localContext.passengers}
              onChange={(e) =>
                setLocalContext({
                  ...localContext,
                  passengers: parseInt(e.target.value),
                })
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-sixt-orange"
            />
            <span className="font-bold text-2xl w-12 text-center">
              {localContext.passengers}
            </span>
          </div>
        </div>

        {/* Duration */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-calendar-days text-sixt-orange"></i> How
            many days?
          </h3>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="1"
              max="30"
              value={localContext.duration}
              onChange={(e) =>
                setLocalContext({
                  ...localContext,
                  duration: parseInt(e.target.value),
                })
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-sixt-orange"
            />
            <span className="font-bold text-2xl w-12 text-center">
              {localContext.duration}
            </span>
          </div>
        </div>

        {/* Luggage */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-bag-shopping text-sixt-orange"></i>{" "}
            Luggage requirements?
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {["Light", "Normal", "Heavy/Sports"].map((type) => (
              <button
                key={type}
                onClick={() =>
                  setLocalContext({ ...localContext, luggage: type })
                }
                className={`py-3 px-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  localContext.luggage === type
                    ? "bg-sixt-black text-white ring-2 ring-offset-2 ring-sixt-black"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {/* Additional Notes */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-comment-dots text-sixt-orange"></i>{" "}
            Anything else?
          </h3>
          <textarea
            value={localContext.additionalNotes || ""}
            onChange={(e) =>
              setLocalContext({
                ...localContext,
                additionalNotes: e.target.value,
              })
            }
            placeholder="e.g. I'm planning a roadtrip to the mountains..."
            className="w-full p-4 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-sixt-orange resize-none h-24"
          />
        </div>

        <button
          onClick={handleNext}
          disabled={!localContext.tripType}
          className="w-full bg-sixt-orange text-white font-bold py-4 rounded-xl shadow-lg hover:bg-orange-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Show Recommendations
        </button>
      </div>
    </div>
  );
};
