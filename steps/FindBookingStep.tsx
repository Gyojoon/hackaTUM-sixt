import React, { useState } from 'react';
import { useBooking } from '../context/BookingContext';
import { api } from '../services/api';
import { MOCK_BOOKING_ID } from '../constants';

export const FindBookingStep: React.FC = () => {
  const { setBooking, nextStep } = useBooking();
  const [input, setInput] = useState(MOCK_BOOKING_ID);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const bookingData = await api.getBooking(input);
      setBooking(bookingData);
      nextStep();
    } catch (err) {
      setError('Booking not found. Try B-123456');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    setLoading(true);
    const newBooking = await api.createBooking();
    setBooking(newBooking);
    setLoading(false);
    nextStep();
  };

  return (
    <div className="flex flex-col items-center justify-center py-10">
      <div className="w-20 h-20 bg-sixt-black rounded-2xl flex items-center justify-center mb-6 shadow-lg">
         <span className="text-sixt-orange text-4xl font-bold">SIX</span>
         <span className="text-white text-4xl font-bold">T</span>
      </div>
      
      <h1 className="text-3xl font-extrabold text-sixt-black mb-2 text-center">Welcome back</h1>
      <p className="text-gray-500 mb-8 text-center">Start your premium experience digital check-in.</p>

      <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        <form onSubmit={handleSearch}>
          <label className="block text-sm font-bold text-gray-700 mb-2">Booking Reference</label>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl text-lg font-mono tracking-wider focus:outline-none focus:border-sixt-orange focus:ring-2 focus:ring-sixt-orange/20 transition-all mb-4"
            placeholder="e.g. B-123456"
          />
          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-sixt-orange text-white font-bold py-4 rounded-xl hover:bg-orange-600 transition-colors flex items-center justify-center gap-2"
          >
            {loading ? <i className="fa-solid fa-circle-notch fa-spin"></i> : 'Start Check-in'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <span className="text-gray-400 text-sm">or</span>
        </div>

        <button 
          onClick={handleCreate}
          className="w-full mt-6 text-sixt-black font-semibold py-3 rounded-xl hover:bg-gray-50 transition-colors border border-gray-200"
        >
          Create New Reservation
        </button>
      </div>
    </div>
  );
};
