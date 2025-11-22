import React, { useState } from 'react';
import { useBooking } from '../context/BookingContext';
import { api } from '../services/api';
import ReactConfetti from 'react-confetti';

export const HandoverStep: React.FC = () => {
  const { selectedVehicle } = useBooking();
  const [action, setAction] = useState<'idle' | 'locking' | 'unlocking' | 'blinking'>('idle');
  const [carState, setCarState] = useState<'locked' | 'unlocked'>('locked');

  const handleAction = async (act: 'locking' | 'unlocking' | 'blinking') => {
    setAction(act);
    try {
        if (act === 'locking') {
            await api.carLock();
            setCarState('locked');
        } else if (act === 'unlocking') {
            await api.carUnlock();
            setCarState('unlocked');
        } else {
            await api.carBlink();
        }
    } catch (e) {
        console.error(e);
    }
    setAction('idle');
  };

  return (
    <div className="flex flex-col items-center pt-6 pb-20 animate-fade-in relative overflow-hidden">
      <ReactConfetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={200} />
      
      <div className="bg-green-100 text-green-700 px-4 py-2 rounded-full font-bold text-sm mb-6 flex items-center gap-2">
        <i className="fa-solid fa-check-circle"></i> Booking Confirmed
      </div>

      <h1 className="text-3xl font-extrabold text-center mb-2">Your Car is Ready!</h1>
      <p className="text-gray-500 text-center mb-8">Head to Parking Spot <span className="font-bold text-sixt-black">B42</span></p>

      <div className="relative w-full max-w-md aspect-video mb-8 group">
        <img 
            src={selectedVehicle?.imageUrl} 
            alt="Your Car" 
            className="w-full h-full object-cover rounded-2xl shadow-2xl"
        />
        {/* Visual Feedback Overlays */}
        {carState === 'locked' && <div className="absolute top-4 right-4 bg-black/70 text-white px-3 py-1 rounded-lg text-xs backdrop-blur-md"><i className="fa-solid fa-lock"></i> Locked</div>}
        {carState === 'unlocked' && <div className="absolute top-4 right-4 bg-green-500/90 text-white px-3 py-1 rounded-lg text-xs backdrop-blur-md"><i className="fa-solid fa-lock-open"></i> Unlocked</div>}
        {action === 'blinking' && <div className="absolute inset-0 bg-white/30 animate-pulse rounded-2xl"></div>}
      </div>

      <div className="grid grid-cols-3 gap-4 w-full max-w-md">
        <button 
            onClick={() => handleAction('unlocking')}
            disabled={action !== 'idle'}
            className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl shadow-md border border-gray-200 active:scale-95 transition-transform hover:border-sixt-orange"
        >
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl">
                {action === 'unlocking' ? <i className="fa-solid fa-spinner fa-spin text-gray-400"></i> : <i className="fa-solid fa-lock-open text-sixt-black"></i>}
            </div>
            <span className="text-xs font-bold">Unlock</span>
        </button>

        <button 
            onClick={() => handleAction('locking')}
            disabled={action !== 'idle'}
            className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl shadow-md border border-gray-200 active:scale-95 transition-transform hover:border-sixt-orange"
        >
            <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-xl">
                {action === 'locking' ? <i className="fa-solid fa-spinner fa-spin text-gray-400"></i> : <i className="fa-solid fa-lock text-sixt-black"></i>}
            </div>
            <span className="text-xs font-bold">Lock</span>
        </button>

        <button 
            onClick={() => handleAction('blinking')}
            disabled={action !== 'idle'}
            className="flex flex-col items-center gap-2 p-4 bg-white rounded-2xl shadow-md border border-gray-200 active:scale-95 transition-transform hover:border-sixt-orange"
        >
            <div className="w-12 h-12 rounded-full bg-sixt-orange text-white flex items-center justify-center text-xl shadow-lg shadow-orange-200">
                 {action === 'blinking' ? <i className="fa-solid fa-spinner fa-spin text-white"></i> : <i className="fa-solid fa-lightbulb"></i>}
            </div>
            <span className="text-xs font-bold text-sixt-orange">Find Car</span>
        </button>
      </div>
      
      <div className="mt-12 text-center">
        <p className="text-sm text-gray-400 mb-4">Need help?</p>
        <button className="text-sixt-orange font-bold hover:underline">Call Support</button>
      </div>
    </div>
  );
};
