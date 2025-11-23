import React, { useState, useRef } from "react";
import { useBooking } from "../context/BookingContext";
import { CustomerContext } from "../types";
import { geminiService } from "../services/geminiService";

export const ContextStep: React.FC = () => {
  const { customerContext, setCustomerContext, nextStep, prevStep } =
    useBooking();
  const [localContext, setLocalContext] =
    useState<CustomerContext>(customerContext);

  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const analyzeText = async (text: string) => {
    if (!text.trim()) return;
    setIsAnalyzing(true);
    const extracted = await geminiService.extractContextFromText(text);
    setLocalContext((prev) => ({ ...prev, ...extracted }));
    setIsAnalyzing(false);
  };

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = async () => {
          const base64data = (reader.result as string).split(",")[1];
          setIsTranscribing(true);
          const text = await geminiService.transcribeAudio(
            base64data,
            blob.type
          );
          setIsTranscribing(false);

          if (text) {
            const currentNotes = localContext.additionalNotes || "";
            const newNotes = (currentNotes ? currentNotes + " " : "") + text;

            // Update notes immediately
            setLocalContext((prev) => ({
              ...prev,
              additionalNotes: newNotes,
            }));

            // Analyze context
            analyzeText(newNotes);
          }
        };
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("Could not access microphone.");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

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
        {/* Additional Notes */}
        <div className="group bg-gradient-to-br from-[#FFF5F0] via-white to-[#FFF0E6] p-1 rounded-2xl shadow-[0_8px_30px_rgb(255,95,0,0.12)] relative overflow-hidden transition-all hover:shadow-[0_8px_40px_rgb(255,95,0,0.18)]">
          <div className="bg-white/40 backdrop-blur-sm p-6 rounded-xl h-full relative">
            {/* Shine effect */}
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-sixt-orange/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex justify-between items-start mb-4 relative z-10">
              <h3 className="font-bold text-lg flex items-center gap-3 text-sixt-black">
                <div className="w-10 h-10 rounded-xl bg-white shadow-sm border border-orange-100 flex items-center justify-center text-sixt-orange">
                  <i className="fa-solid fa-wand-magic-sparkles text-lg"></i>
                </div>
                Tell us about your trip
              </h3>
            </div>

            <div className="relative z-10">
              <textarea
                value={localContext.additionalNotes || ""}
                onChange={(e) =>
                  setLocalContext({
                    ...localContext,
                    additionalNotes: e.target.value,
                  })
                }
                onBlur={() => analyzeText(localContext.additionalNotes || "")}
                placeholder="Describe your trip (e.g., 'Family roadtrip to the Alps with ski gear')..."
                className="w-full p-5 pb-16 rounded-2xl bg-white border border-orange-100 focus:border-sixt-orange focus:ring-4 focus:ring-sixt-orange/10 transition-all resize-none h-40 shadow-sm text-sixt-black placeholder-gray-400 text-base leading-relaxed"
              />

              <div className="absolute bottom-4 right-4 left-4 flex justify-between items-center pointer-events-none">
                <span className="text-xs font-medium text-sixt-orange/80 italic pl-1 transition-opacity duration-300">
                  {isAnalyzing
                    ? "Analyzing your request..."
                    : isTranscribing
                    ? "Listening..."
                    : ""}
                </span>

                <button
                  onClick={
                    isRecording ? handleStopRecording : handleStartRecording
                  }
                  disabled={isTranscribing || isAnalyzing}
                  className={`pointer-events-auto flex items-center gap-2.5 px-5 py-2.5 rounded-xl transition-all shadow-lg transform hover:-translate-y-0.5 active:translate-y-0 font-bold text-sm ${
                    isRecording
                      ? "bg-red-500 text-white animate-pulse shadow-red-500/30"
                      : "bg-sixt-black text-white hover:bg-gray-900 shadow-gray-900/20 hover:shadow-gray-900/30"
                  }`}
                >
                  {isTranscribing || isAnalyzing ? (
                    <>
                      <i className="fa-solid fa-circle-notch fa-spin"></i>
                      <span>Processing</span>
                    </>
                  ) : (
                    <>
                      <i
                        className={`fa-solid ${
                          isRecording ? "fa-stop" : "fa-microphone"
                        }`}
                      ></i>
                      <span>
                        {isRecording ? "Stop Recording" : "Voice Input"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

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
              max="5"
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

        {/* Price Range */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-tag text-sixt-orange"></i> Max Price per
            Day
          </h3>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min="0"
              max="100"
              step="10"
              value={localContext.priceRange ?? 100}
              onChange={(e) =>
                setLocalContext({
                  ...localContext,
                  priceRange: parseInt(e.target.value),
                })
              }
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-sixt-orange"
            />
            <span className="font-bold text-xl w-20 text-center">
              €{localContext.priceRange ?? 100}
            </span>
          </div>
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
