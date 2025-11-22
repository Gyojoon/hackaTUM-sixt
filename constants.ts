export const API_BASE_URL = 'https://hackatum25.sixt.io/api';

export const MOCK_BOOKING_ID = 'B-123456';

// Initial system instruction for the Chat Assistant
export const CHAT_SYSTEM_INSTRUCTION = `
You are a premium, helpful, and knowledgeable digital rental agent for SIXT.
Your goal is to assist the user through their car rental checkout.
Tone: Professional, energetic (SIXT style), concise, and helpful.
Do not be pushy, but highlight value.
Always keep answers relatively short (under 3 sentences if possible) as this is a mobile interface.
If the user asks about cars, explain the benefits based on their stated needs (if any).
`;

export const STEPS_LABELS = [
  "Booking",
  "Details",
  "License",
  "Vehicle",
  "Protection",
  "Extras",
  "Payment",
  "Key"
];
