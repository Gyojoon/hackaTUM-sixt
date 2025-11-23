import React, { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext';

export const LicenseStep: React.FC = () => {
  const { nextStep, prevStep } = useBooking();
  const [status, setStatus] = useState<'scanning' | 'verified'>('scanning');

  useEffect(() => {
    const timer = setTimeout(() => {
      setStatus('verified');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-12 animate-fade-in text-center">
      <div className="mb-4 self-start w-full max-w-xl px-4">
        <button
          onClick={() => prevStep()}
          className="text-sm text-sixt-black/70 hover:text-sixt-black flex items-center gap-2"
        >
          <i className="fa-solid fa-arrow-left"></i>
          Back
        </button>
      </div>

      <h2 className="text-2xl font-extrabold text-sixt-black mb-8">Driver Verification</h2>
      
      <div className="relative w-48 h-48 mb-8">
        {status === 'scanning' ? (
          <>
             <div className="absolute inset-0 border-4 border-gray-200 rounded-full"></div>
             <div className="absolute inset-0 border-4 border-t-sixt-orange border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
             <div className="absolute inset-0 flex items-center justify-center">
                <i className="fa-solid fa-id-card text-5xl text-gray-300 animate-pulse"></i>
             </div>
          </>
        ) : (
          <div className="w-full h-full bg-green-100 rounded-full flex items-center justify-center animate-pop-in">
             <i className="fa-solid fa-check text-6xl text-green-500"></i>
          </div>
        )}
      </div>

      <h3 className="text-xl font-bold mb-2">
        {status === 'scanning' ? 'Verifying Digital ID...' : 'License Verified'}
      </h3>
      <p className="text-gray-500 max-w-xs mx-auto">
        {status === 'scanning' 
          ? 'Connecting to secure identity provider.' 
          : 'Max Mustermann, verified successfully.'}
      </p>

      {status === 'verified' && (
        <button 
          onClick={nextStep}
          className="mt-8 px-12 py-3 bg-sixt-black text-white font-bold rounded-xl hover:bg-gray-800 transition-all animate-fade-in-up"
        >
          Continue to Fleet
        </button>
      )}
    </div>
  );
};
