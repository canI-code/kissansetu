# KissanSetu 🌾🚜

**KissanSetu** is an AI-powered digital companion designed for Indian farmers to simplify daily agricultural operations.

This is a prototype web application built entirely as a static frontend (Vanilla Vite + HTML/CSS/JS) with no backend database. It uses the browser's `localStorage` for session management and dynamically fetches data using APIs.

## 🌟 Key Features
- **Hire Workers**: Find skilled farm laborers for harvesting, plowing, spraying, etc.
- **Rent Equipment**: Access tractors, harvesters, and pumps on simple daily/hourly rental rates.
- **Government Schemes**: Match with the best schemes based on an AI analysis of your farmer profile.
- **Multi-lingual Support**: Fully localized in English, Hindi, Punjabi, Gujarati, Marathi, Tamil, Telugu, and Bengali.
- **AI Integration**: Powered by Groq API (Llama 3.3 70B) for:
  - Chat assistance and farming tips
  - Intelligent worker & equipment recommendations
  - Scheme analysis
  - Natural language search
- **Voice Navigation**: Simulated voice interactions to support low-literacy users.

## 🛠️ Tech Stack
- Frontend Engine: **Vite**
- Architecture: **Vanilla JavaScript, HTML5, Vanilla CSS**
- Styling: **Glassmorphism UI** with fully responsive mobile-first design
- Icons: **Lucide Icons**
- Data Storage: **localStorage (Client-side)**
- APIs: **Unsplash API** (Images), **Groq API** (LLM/AI)

## 🚀 Running Locally
1. Clone the repository
2. Install dependencies: `npm install`
3. Start the dev server: `npm run dev`

## 🌐 Deploying to GitHub Pages
This project is configured to deploy automatically via GitHub Actions. Whenever code is pushed to the `main` branch, it builds the Vite app and deploys it to the `github-pages` environment.

*Note: Since there is no backend, API keys are currently present in the frontend JavaScript files structure for the sake of this prototype demo.*
