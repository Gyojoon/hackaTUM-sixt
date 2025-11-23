import React, { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useBooking } from "../context/BookingContext";
import { geminiService } from "../services/geminiService";
import { ChatMessage } from "../types";

export const ChatAssistant: React.FC = () => {
  const { customerContext, selectedVehicle, selectedProtection, booking } =
    useBooking();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! I'm your SIXT assistant. Ask me anything about your rental.",
      timestamp: Date.now(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages, isOpen]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMsg: ChatMessage = {
      role: "user",
      content: input,
      timestamp: Date.now(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const contextSnapshot = {
      // Booking information
      bookingId: booking?.id,
      customerName: booking?.customerName,
      pickupLocation: booking?.location,
      rentalDates: booking?.dates
        ? {
            start: booking.dates.start,
            end: booking.dates.end,
          }
        : null,
      basePrice: booking?.basePrice,

      // Customer preferences
      tripType: customerContext.tripType,
      passengers: customerContext.passengers,
      luggage: customerContext.luggage,
      drivingComfort: customerContext.drivingComfort,
      budgetFocus: customerContext.budgetFocus,
      totalBudget: customerContext.priceRange,
      duration: customerContext.duration,
      additionalNotes: customerContext.additionalNotes,

      // Selected items
      selectedVehicle: selectedVehicle
        ? {
            name: selectedVehicle.name,
            category: selectedVehicle.category,
            price: selectedVehicle.price,
            features: selectedVehicle.features,
            transmission: selectedVehicle.transmission,
            seats: selectedVehicle.seats,
            bags: selectedVehicle.bags,
          }
        : null,
      selectedProtection: selectedProtection
        ? {
            name: selectedProtection.name,
            price: selectedProtection.price,
            description: selectedProtection.description,
            coverageLevel: selectedProtection.coverageLevel,
          }
        : null,
    };

    const history = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      content: m.content,
    }));
    history.push({ role: "user", content: userMsg.content });

    const response = await geminiService.chat(history, contextSnapshot);

    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: response, timestamp: Date.now() },
    ]);
    setIsTyping(false);
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-sixt-orange rounded-full shadow-xl flex items-center justify-center text-white hover:scale-105 transition-transform"
      >
        {isOpen ? (
          <i className="fa-solid fa-xmark text-2xl"></i>
        ) : (
          <i className="fa-solid fa-robot text-2xl"></i>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-80 sm:w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-fade-in-up">
          <div className="bg-sixt-black text-white p-4 flex items-center gap-2">
            <i className="fa-solid fa-robot text-sixt-orange"></i>
            <h3 className="font-bold">SIXT Assistant</h3>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-gray-50 scrollbar-hide">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex mb-4 ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-sixt-orange text-white rounded-br-none"
                      : "bg-white shadow-sm text-gray-800 rounded-bl-none border border-gray-100"
                  }`}
                >
                  {msg.role === "user" ? (
                    msg.content
                  ) : (
                    <div className="chat-markdown">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          p: ({ node, ...props }) => (
                            <p className="mb-2 last:mb-0" {...props} />
                          ),
                          ul: ({ node, ...props }) => (
                            <ul
                              className="list-disc list-inside mb-2 last:mb-0 space-y-1"
                              {...props}
                            />
                          ),
                          ol: ({ node, ...props }) => (
                            <ol
                              className="list-decimal list-inside mb-2 last:mb-0 space-y-1"
                              {...props}
                            />
                          ),
                          li: ({ node, ...props }) => (
                            <li className="leading-relaxed" {...props} />
                          ),
                          strong: ({ node, ...props }) => (
                            <strong className="font-bold" {...props} />
                          ),
                          em: ({ node, ...props }) => (
                            <em className="italic" {...props} />
                          ),
                          a: ({ node, ...props }) => (
                            <a
                              className="text-sixt-orange underline hover:text-orange-600"
                              target="_blank"
                              rel="noopener noreferrer"
                              {...props}
                            />
                          ),
                          code: ({ node, ...props }) => (
                            <code
                              className="bg-gray-100 px-1 py-0.5 rounded text-xs"
                              {...props}
                            />
                          ),
                          h1: ({ node, ...props }) => (
                            <h1 className="text-lg font-bold mb-2" {...props} />
                          ),
                          h2: ({ node, ...props }) => (
                            <h2
                              className="text-base font-bold mb-2"
                              {...props}
                            />
                          ),
                          h3: ({ node, ...props }) => (
                            <h3 className="text-sm font-bold mb-1" {...props} />
                          ),
                        }}
                      >
                        {msg.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start mb-4">
                <div className="bg-white shadow-sm rounded-2xl px-4 py-3 rounded-bl-none border border-gray-100">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-100"></div>
                    <div className="w-2 h-2 bg-gray-300 rounded-full animate-bounce delay-200"></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-white border-t border-gray-100 flex gap-2">
            <input
              type="text"
              className="flex-1 bg-gray-100 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sixt-orange/50"
              placeholder="Ask about cars, prices..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
            />
            <button
              onClick={handleSend}
              className="w-9 h-9 bg-sixt-black rounded-full text-white flex items-center justify-center hover:bg-gray-800"
            >
              <i className="fa-solid fa-paper-plane text-xs"></i>
            </button>
          </div>
        </div>
      )}
    </>
  );
};
