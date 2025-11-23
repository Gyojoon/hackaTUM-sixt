# SIXT Digital Checkout 🚗

An AI-powered, streamlined digital checkout application for SIXT car rental services. This application uses Google's Gemini AI to provide personalized vehicle recommendations and an intelligent chat assistant to guide users through the rental process.

## 🌟 Features

### Multi-Step Checkout Flow

The app guides users through a comprehensive 7-step checkout process:

1. **Find Booking** - Retrieve existing booking by ID
2. **Context Gathering** - Collect trip preferences (type, passengers, luggage, budget, etc.)
3. **License Verification** - Verify driver's license information
4. **Vehicle Selection** - AI-powered vehicle recommendations based on user preferences
5. **Protection Plans** - Select insurance and protection coverage
6. **Payment Summary** - Review and confirm total costs
7. **Vehicle Handover** - Complete the rental process

### AI-Powered Features

- **Smart Vehicle Recommendations**: Gemini AI analyzes user preferences (trip type, passengers, budget, comfort) to recommend the best vehicles
- **Intelligent Chat Assistant**: Real-time chatbot with full context awareness that can answer questions about rentals, vehicles, and pricing
- **Markdown Support**: Rich text formatting in chat responses for better readability

### User Experience

- **Dynamic Filtering**: Filter vehicles by category, features, fuel type, seats, and total budget
- **Context-Aware**: All user inputs are tracked and available to the chat assistant
- **Responsive Design**: Modern UI with Tailwind CSS and smooth animations
- **Real-time Updates**: Live vehicle availability and pricing

## 🛠️ Technology Stack

- **Frontend**: React + TypeScript
- **Build Tool**: Vite
- **AI/ML**: Google Gemini AI (`@google/genai`)
- **Styling**: Tailwind CSS

## 📋 Prerequisites

- **Node.js** (v20.11.1 or higher recommended)
- **npm** (v10.x or higher)
- **Google Gemini API Key**

## 🚀 Run Locally

1. **Clone the repository**

   ```bash
   git clone https://github.com/m-kuehnle/hackaTUM-sixt.git
   cd sixt-digital-checkout
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   Create a `.env.local` file in the root directory and add your Gemini API key:

   ```
   API_KEY=your_gemini_api_key_here
   ```

4. **Run the development server**

   ```bash
   npm run dev
   ```

5. **Open your browser**

   Navigate to `http://localhost:3000` (or the port shown in terminal)


## 📦 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build

## 🤖 AI Integration

The app uses Google's Gemini AI for:

### Vehicle Recommendations

- Analyzes customer context (trip type, passengers, luggage, comfort, budget)
- Scores vehicles based on relevance to user needs
- Provides detailed reasoning for each recommendation

### Protection Plan Recommendations

- Suggests appropriate insurance coverage based on trip type and vehicle
- Explains benefits and coverage levels

### Chat Assistant

- Context-aware responses using full booking and preference data
- Markdown-formatted responses with bold text, lists, and links
- Maintains conversation history for coherent dialogue

## 🎨 Key Features Explained

### Total Budget Calculation

The app uses **total rental budget** instead of daily rates:

- Users set a total budget for the entire rental period
- Vehicle filtering automatically calculates: `daily_price × duration ≤ total_budget`
- More intuitive for budget planning

### Smart Context Management

The chat assistant has access to:

- Booking details (ID, dates, location, customer name)
- User preferences (trip type, passengers, luggage, comfort, budget)
- Selected vehicle and protection plan details
- Rental duration and additional notes

## 👥 Authors

- **Sarah Gerner**
- **Manuel Kühnle**
- **Gyojoon Gu**

## 📄 License

This project was developed as part of HackaTUM 2025.

---

Made with ❤️ for SIXT
