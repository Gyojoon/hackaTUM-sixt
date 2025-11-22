import React, { useEffect, useState } from "react";
import { useBooking } from "../context/BookingContext";
import { api } from "../services/api";
import { geminiService } from "../services/geminiService";
import { Protection, Recommendation } from "../types";

export const ProtectionStep: React.FC = () => {
  const { booking, customerContext, setSelectedProtection, nextStep } =
    useBooking();
  const [recommendations, setRecommendations] = useState<
    Recommendation<Protection>[]
  >([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProtections = async () => {
      if (!booking) return;
      const protections = await api.getProtections(booking.id);
      const recs = await geminiService.recommendProtections(
        customerContext,
        protections
      );
      setRecommendations(recs);
      setLoading(false);
    };
    fetchProtections();
  }, [booking, customerContext]);

  const handleSelect = async (protection: Protection) => {
    if (!booking) return;
    await api.assignProtection(booking.id, protection.id);
    setSelectedProtection(protection);
    nextStep();
  };

  if (loading)
    return (
      <div className="p-10 text-center">
        <i className="fa-solid fa-shield-halved fa-spin text-4xl text-gray-300"></i>
      </div>
    );

  return (
    <div className="animate-fade-in">
      <h2 className="text-2xl font-extrabold text-sixt-black mb-6">
        Protect Your Journey
      </h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {recommendations.map((rec, index) => (
          <div
            key={rec.item.id}
            onClick={() => handleSelect(rec.item)}
            className={`relative p-6 rounded-2xl cursor-pointer transition-all border-2 flex flex-col justify-between h-full ${
              index === 0
                ? "bg-sixt-black text-white border-sixt-black shadow-xl scale-105 z-10"
                : "bg-white text-gray-800 border-gray-100 hover:border-gray-300"
            }`}
          >
            {index === 0 && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-sixt-orange text-white text-xs font-bold px-4 py-1 rounded-full shadow-sm">
                AI RECOMMENDED
              </div>
            )}

            <div>
              <h3 className="font-bold text-xl mb-1">{rec.item.name}</h3>
              <div className="text-3xl font-extrabold mb-4">
                {rec.item.price === 0 ? "Free" : `€${rec.item.price}`}
                <span className="text-sm font-normal opacity-70">/day</span>
              </div>
              <p
                className={`text-sm mb-4 ${
                  index === 0 ? "text-gray-300" : "text-gray-500"
                }`}
              >
                {rec.item.description}
              </p>

              <div
                className={`p-3 rounded-lg mb-4 text-sm italic ${
                  index === 0
                    ? "bg-gray-800 text-gray-200"
                    : "bg-orange-50 text-gray-700"
                }`}
              >
                <i className="fa-solid fa-robot mr-2 opacity-70"></i>
                {rec.reasoning}
              </div>
            </div>

            <ul className="text-sm space-y-2 mb-6">
              {rec.item.includes.slice(0, 3).map((inc) => (
                <li key={inc.id} className="flex items-start gap-2">
                  <i className="fa-solid fa-check text-green-500 mt-1"></i>
                  <span>{inc.title}</span>
                </li>
              ))}
              {rec.item.excludes.slice(0, 2).map((exc) => (
                <li key={exc.id} className="flex items-start gap-2 opacity-50">
                  <i className="fa-solid fa-xmark text-red-500 mt-1"></i>
                  <span className="line-through">{exc.title}</span>
                </li>
              ))}
            </ul>

            <button
              className={`w-full py-3 rounded-xl font-bold ${
                index === 0
                  ? "bg-white text-sixt-black"
                  : "bg-sixt-black text-white"
              }`}
            >
              Add Protection
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
