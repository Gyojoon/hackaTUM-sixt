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
    const merged = scored.map((rec) => ({
      ...rec.item,               // full Protection object
      aiScore: rec.score,        // rename
      aiReasoning: rec.reasoning // rename
    }));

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
            className={`relative p-6 rounded-2xl cursor-pointer transition-all border-2 
            flex flex-col justify-between h-full 
            ${index === 0 ? 
              "bg-sixt-black text-white border-sixt-orange shadow-xl scale-105" : 
              "bg-white text-gray-800 border-gray-200 hover:border-gray-300"
            }`}
          >
            {index === 0 && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-sixt-orange text-white text-xs font-bold px-4 py-1 rounded-full shadow-sm">
                AI RECOMMENDED — {p.aiScore}%
              </div>
            )}

            <div>
              <h3 className="font-bold text-xl mb-1">{p.name}</h3>
              <div className="text-3xl font-extrabold mb-4">
                {p.price === 0 ? "Free" : `€${p.price}`}
                <span className="text-sm font-normal opacity-70">/day</span>
              </div>

              <p className={`text-sm mb-4 ${index === 0 ? "text-gray-300" : "text-gray-500"}`}>
                {p.aiReasoning}
              </p>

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
              className={`w-full py-3 rounded-xl font-bold 
              ${index === 0 ? "bg-white text-sixt-black" : "bg-sixt-black text-white"}
              `}
            >
              Select Protection
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
