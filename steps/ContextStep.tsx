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
            setLocalContext((prev) => ({
              ...prev,
              additionalNotes:
                (prev.additionalNotes ? prev.additionalNotes + " " : "") + text,
            }));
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

        {/* Additional Notes */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
            <i className="fa-solid fa-comment-dots text-sixt-orange"></i>{" "}
            Anything else?
          </h3>
          <div className="relative">
            <textarea
              value={localContext.additionalNotes || ""}
              onChange={(e) =>
                setLocalContext({
                  ...localContext,
                  additionalNotes: e.target.value,
                })
              }
              placeholder="e.g. I'm planning a roadtrip to the mountains..."
              className="w-full p-4 pr-12 rounded-xl bg-gray-50 border-none focus:ring-2 focus:ring-sixt-orange resize-none h-24"
            />
            <button
              onClick={isRecording ? handleStopRecording : handleStartRecording}
              disabled={isTranscribing}
              className={`absolute right-3 bottom-3 p-2 rounded-full transition-all ${
                isRecording
                  ? "bg-red-500 text-white animate-pulse"
                  : "bg-gray-200 text-gray-600 hover:bg-gray-300"
              }`}
              title={isRecording ? "Stop Recording" : "Start Recording"}
            >
              {isTranscribing ? (
                <i className="fa-solid fa-spinner fa-spin"></i>
              ) : (
                <i
                  className={`fa-solid ${
                    isRecording ? "fa-stop" : "fa-microphone"
                  }`}
                ></i>
              )}
            </button>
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
