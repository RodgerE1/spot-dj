# SpotDJ

SpotDJ is a web-based Spotify player that uses Google's Gemini AI to generate DJ trivia and commentary between songs.

## Features
- **AI DJ**: Generates interesting trivia about the current song using Gemini.
- **DJ Personas**: Choose from different DJ personalities (Standard, Hype Man, Chill, Roast Master, Pirate).
- **Smart Volume Ducking**: Automatically lowers music volume while the DJ speaks.
- **Spotify Integration**: Controls your Spotify playback directly.

## Technology
- **Trivia Generation**: Powered by **Google Gemini API** (specifically `gemini-2.0-flash`) to create engaging and context-aware song facts.
- **Text-to-Speech**: Uses **Microsoft Edge TTS** (`edge-tts`) for high-quality, natural-sounding voice synthesis without requiring API keys.

## Prerequisites
- Node.js installed.
- A Spotify Premium account.
- A Google Cloud Project with Gemini API access.

## Setup

1.  **Server Setup**
    -   Navigate to the `server` directory: `cd server`
    -   Install dependencies: `npm install`
    -   Create a `.env` file with your credentials (see `.env.example` if available, or ask the developer).
        -   `SPOTIFY_CLIENT_ID`
        -   `SPOTIFY_CLIENT_SECRET`
        -   `SPOTIFY_REDIRECT_URI`
        -   `GEMINI_API_KEY`

2.  **Client Setup**
    -   Navigate to the `client` directory: `cd client`
    -   Install dependencies: `npm install`

## How to Run

You need to run both the server and the client in separate terminals.

### Terminal 1: Server
```bash
cd server
npm run dev
# Server runs on http://localhost:3001
```

### Terminal 2: Client
```bash
cd client
npm run dev
# Client runs on http://localhost:5173 (usually)
```

## Usage
1.  Open the client URL in your browser.
2.  Log in with Spotify.
3.  Play a song on Spotify (select "SpotDJ Web Player" as the device if needed).
4.  Click "Play with DJ Intro" or enable "Auto-DJ Mode".
