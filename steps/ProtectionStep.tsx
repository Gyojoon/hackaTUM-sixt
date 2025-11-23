import React, { useEffect, useState } from 'react';
import { useBooking } from '../context/BookingContext';
import { api } from '../services/api';
import { geminiService } from '../services/geminiService';
import { Protection } from '../types';

export const ProtectionStep: React.FC = () => {
  const { booking, customerContext, setSelectedProtection, nextStep, prevStep } = useBooking();
  const [protections, setProtections] = useState<(Protection & { aiScore: number; aiReasoning: string; })[]>([]);
  const [loading, setLoading] = useState(true);

useEffect(() => {
  const fetchProtections = async () => {
    if (!booking) return;

    // 1. Load all protections from API
    const apiProtections = await api.getProtections(booking.id);

    // 2. Score protections with AI (WITHOUT filtering)
    const scored = await geminiService.recommendProtections(customerContext, apiProtections);

    // 3. Transform AI results → UI format
    // Convert prices from USD -> EUR using fixed rate and keep AI fields
    const EUR_RATE = 0.87;
    const merged = scored.map((rec) => {
      const priceUsd = typeof rec.item.price === 'number' ? rec.item.price : 0;
      const priceEur = Math.round(priceUsd * EUR_RATE * 100) / 100; // 2 decimals
      return {
        ...rec.item,
        price: priceEur,
        aiScore: rec.score,
        aiReasoning: rec.reasoning
      } as (Protection & { aiScore: number; aiReasoning: string; });
    });

    // 4. Sort by AI score
    merged.sort((a, b) => b.aiScore - a.aiScore);

    setProtections(merged);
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

  if (loading) {
    return (
      <div className="p-10 text-center">
        <i className="fa-solid fa-shield-halved fa-spin text-4xl text-gray-300"></i>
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

      <h2 className="text-2xl font-extrabold text-sixt-black mb-6">Protect Your Journey</h2>

      <div className="grid gap-4 sm:grid-cols-3">
        {protections.map((p, index) => (
          <div
            key={p.id}
            onClick={() => handleSelect(p)}
            className={
              "relative p-6 rounded-2xl cursor-pointer transition-all transform border-2 flex flex-col justify-between h-full bg-white text-gray-800 border-gray-200 hover:shadow-xl hover:scale-105 hover:border-sixt-orange"
            }
          >
            {/* Single Recommendation badge only for the top-scored protection */}
            {index === 0 && (
              <div className="absolute -top-3 -right-3 bg-sixt-orange text-white text-xs font-bold px-3 py-0.5 rounded-full shadow-sm">
                Recommendation
              </div>
            )}

            <div>
              <h3 className="font-bold text-xl mb-1">{p.name}</h3>
              <div className="text-3xl font-extrabold mb-4">
                {p.price === 0 ? "Free" : `€${p.price.toFixed(2)}`}
                <span className="text-sm font-normal opacity-70">/day</span>
              </div>

              <div className="bg-orange-50 border border-orange-100 rounded-lg p-2 mb-3 flex gap-2 items-start">
                <i className="fa-solid fa-robot text-sixt-orange mt-1 text-xs"></i>
                <p className="text-xs text-gray-700 italic">
                  "{p.aiReasoning}"
                </p>
              </div>

              <ul className="text-sm space-y-2 mb-6">
                {p.includes.length === 0 && (
                  <li className="text-gray-500 italic">No additional coverage</li>
                )}
                {p.includes.map((inc) => (
                  <li key={inc.id} className="flex items-center">
                    <i className="fa-solid fa-check mr-2 text-green-500"></i>
                    {inc.title}
                  </li>
                ))}
              </ul>
            </div>

            <button
              className={`w-full py-3 rounded-xl font-bold bg-sixt-black text-white hover:bg-sixt-orange transition-colors`}
            >
              Select Protection
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
