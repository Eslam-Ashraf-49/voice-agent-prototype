# LiveKit + Gemini Live Voice Agent

This repository contains a **ready-to-run prototype** for building a
real-time **Voice Agent** powered by:

-   **LiveKit** (WebRTC audio transport & agent presence)
-   **Gemini Live API** (real-time multimodal model with streaming
    audio)
-   **RAG** (Retrieval-Augmented Generation using FAISS + Sentence
    Transformers)
-   **React Frontend** (simple mic interface + audio playback)

------------------------------------------------------------------------

## 📌 Features

### 🎤 Real-time Voice Agent

-   Joins a LiveKit room as an autonomous agent participant\
-   Receives user audio, forwards it to **Gemini Live**\
-   Streams Gemini audio responses back to the room

### 📚 RAG (Retrieval-Augmented Generation)

-   Python microservice using:
    -   **FAISS** for fast vector search\
    -   **Sentence Transformers** for embeddings\
-   Injects retrieved context into Gemini Live prompts

### 🌐 Frontend Interface

-   Built with React + LiveKit Client SDK\
-   Publishes microphone audio\
-   Plays agent audio responses

### 🔐 Token Server

-   Node.js service for minting LiveKit access tokens\
-   Used by both the frontend and the agent

------------------------------------------------------------------------

## 📁 Project Structure

    voice-agent-prototype/
    ├─ frontend/          # React interface
    ├─ agent/             # Node.js LiveKit ↔ Gemini Live gateway
    ├─ rag_service/       # Python RAG microservice
    ├─ token_server/      # LiveKit token generator
    ├─ .env.example
    └─ README.md

------------------------------------------------------------------------

## 🚀 Quickstart

### 1. Clone & configure environment

    cp .env.example .env

Edit `.env` and fill in: - `LIVEKIT_API_KEY` - `LIVEKIT_API_SECRET` -
`LIVEKIT_URL` - `GEMINI_API_KEY`

------------------------------------------------------------------------

## 2. Start RAG service

    cd rag_service
    pip install -r requirements.txt
    python rag_server.py

Runs on:

    http://localhost:8000

------------------------------------------------------------------------

## 3. Start Token Server

    cd token_server
    npm install
    node server.js

Token endpoint:

    http://localhost:3000/token

------------------------------------------------------------------------

## 4. Start the Agent (LiveKit ↔ Gemini Live)

    cd agent
    npm install
    node index.js

> Note: Uses `wrtc`, which requires system build tools.\
> You may need:\
> **Ubuntu**: `apt install build-essential`\
> **Windows**: Build Tools for Visual Studio\
> **macOS**: Xcode Command Line Tools

------------------------------------------------------------------------

## 5. Start the Frontend

    cd frontend
    npm install
    npm run dev

Open:

    http://localhost:5173

Click **Join Room & Talk** → Speak → Hear Gemini-generated responses.

------------------------------------------------------------------------

## ⚠️ Important Notes

### Gemini Live Audio Schema

The agent contains placeholders where you must insert the exact
WebSocket message structure for Gemini Live audio packets.

Follow your Gemini Live API docs for fields like: - `audio_input` -
`audio_output` - `session_config` - `event` - OPUS or PCM encoding
requirements

### LiveKit Agent Audio Frames

Node.js does not natively support WebRTC audio capture.\
We rely on `wrtc` + LiveKit client, but depending on environment you may
need LiveKit Agent SDK.

------------------------------------------------------------------------

## 🧠 RAG Knowledge Base

Edit KB inside:

    rag_service/rag_server.py

Replace the list:

``` python
KB = [
  {"id": "faq1", "text": "Our product ships in 3–5 business days."},
  ...
]
```

------------------------------------------------------------------------

## 🛠 Future Improvements

-   PCM/Opus transcoding pipeline for full duplex real-time audio
-   Agent speech activity detection
-   Replace FAISS in-memory index with persistent DB (e.g. Qdrant /
    Chroma)
-   Deploy LiveKit Cloud + Gemini Live production environment

------------------------------------------------------------------------

## 📞 Need Help?

I can generate: - Full Docker Compose setup\
- Extended RAG pipeline\
- Production-ready agent with streaming PCM to Gemini Live\
- Full API reference for your environment

Just ask!

------------------------------------------------------------------------

## ✔️ License

MIT --- use freely for prototypes and production.
