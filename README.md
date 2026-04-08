# Prism 🌈

> Your face, your sound. Real-time facial emotion detection → chord progression generation.

Prism reads your expression through your webcam, detects your emotion using on-device ML, and maps it to a musical chord progression via a C# backend API. Play the result directly in the browser.

## How It Works

1. **Frontend** (React + face-api.js + Tone.js)
   - Captures webcam feed
   - Runs TinyFaceDetector + FaceExpressionNet locally (no API key needed)
   - Sends detected emotion to the C# backend
   - Plays the returned chord progression using Tone.js

2. **Backend** (ASP.NET Core C#)
   - `POST /api/chords` — accepts `{ "emotion": "happy" }`, returns chord progression
   - `GET /api/chords/emotions` — lists all supported emotions
   - Pure logic layer: emotion → music theory mapping

## Supported Emotions

| Emotion   | Scale         | Example Chords       |
|-----------|---------------|----------------------|
| happy     | C Major       | C · G · Am · F       |
| sad       | A Minor       | Am · F · C · G       |
| angry     | D Minor       | Dm · Bb · Gm · A     |
| surprised | C / A Minor   | C · E7 · Am · Dm     |
| fearful   | A Minor       | Am · E · F · E       |
| disgusted | G Minor       | Gm · Eb · Bb · F#    |
| neutral   | C Major       | C · Am · F · G       |

## Setup

### Backend (C# API)

Requirements: [.NET 8 SDK](https://dotnet.microsoft.com/download)

```bash
cd backend/Prism.Api
dotnet run
# API runs at http://localhost:5000
```

### Frontend (React)

Requirements: Node.js 18+

```bash
cd frontend
npm install
npm run dev
# App runs at http://localhost:3000
```

Open `http://localhost:3000`, allow camera access, and you're live.

## Project Structure

```
prism/
├── backend/
│   └── Prism.Api/
│       ├── Controllers/
│       │   └── ChordsController.cs   # Emotion → chord mapping
│       ├── Program.cs                # App setup + CORS
│       └── Prism.Api.csproj
└── frontend/
    ├── src/
    │   ├── App.jsx                   # Main component
    │   ├── App.css
    │   ├── index.css
    │   └── main.jsx
    ├── index.html
    ├── package.json
    └── vite.config.js
```

## Tech Stack

| Layer     | Tech                          |
|-----------|-------------------------------|
| Backend   | C# · ASP.NET Core 8           |
| Frontend  | React · Vite                  |
| Detection | face-api.js (on-device ML)    |
| Audio     | Tone.js                       |
| Styling   | Pure CSS · Google Fonts       |

## Future Ideas

- [ ] Add a visual waveform that responds to the chord being played
- [ ] Persist emotion history and show a mood timeline
- [ ] Let users export the chord progression as MIDI
- [ ] Fine-tune chord mappings per musical genre (jazz, classical, lo-fi)
