import React, { useState } from "react";
import { useBooking } from "../context/BookingContext";
import { api } from "../services/api";

export const FindBookingStep: React.FC = () => {
  const { setBooking, nextStep } = useBooking();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async () => {
    setLoading(true);
    setError("");
    try {
      const newBooking = await api.createBooking();
      setBooking(newBooking);
      nextStep();
    } catch (error) {
      console.error("Failed to create booking", error);
      setError("Failed to start check-in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-10">
      <div className="w-20 h-20 bg-sixt-black rounded-2xl flex items-center justify-center mb-6 shadow-lg">
        <span className="text-sixt-orange text-4xl font-bold">SIX</span>
        <span className="text-white text-4xl font-bold">T</span>
      </div>

      <h1 className="text-3xl font-extrabold text-sixt-black mb-2 text-center">
        Welcome
      </h1>
      <p className="text-gray-500 mb-8 text-center">
        Start your premium experience digital check-in.
      </p>

      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        {error && (
          <p className="text-red-500 text-sm mb-4 text-center">{error}</p>
        )}
        <button
          onClick={handleStart}
          disabled={loading}
          className="w-full bg-sixt-orange text-white font-bold py-4 rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
        >
          {loading ? (
            <i className="fa-solid fa-circle-notch fa-spin"></i>
          ) : (
            "Start Digital Check-in"
          )}
        </button>
      </div>
    </div>
  );
};
