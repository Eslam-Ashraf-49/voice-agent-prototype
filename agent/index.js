/**
Upgraded Agent (prototype)
- Connects to LiveKit with livekit-client + wrtc
- Subscribes to remote audio tracks (user mic)
- Uses prism-media + ffmpeg to transcode incoming Opus to PCM16 (16kHz)
- Sends PCM audio as base64 chunks to Gemini Live WebSocket
- Receives Gemini audio (base64 PCM/Opus) and publishes it back to LiveKit as a local audio track

Important:
- Gemini Live message schema differs by version. Replace the `sendToGemini` and ws message parsing
  with the exact format required by your Gemini Live credentials/docs.
- This agent demonstrates the pipeline/transformations; you may need to adjust sample rates, pcm format,
  and message framing to match Gemini Live expectations.

Prerequisites:
- Install ffmpeg on the host (used by prism-media spawn)
- Install node build tools for wrtc
*/

require('dotenv').config();
const { connect, LocalAudioTrack } = require('livekit-client');
const wrtc = require('wrtc');
const axios = require('axios');
const WebSocket = require('ws');
const prism = require('prism-media');
const fs = require('fs');

const TOKEN_SERVER = process.env.TOKEN_SERVER_URL || 'http://localhost:3000';
const ROOM = process.env.LIVEKIT_ROOM || 'demo-room';
const GEMINI_WS = process.env.GEMINI_WS_URL;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const AGENT_ID = `agent-${Math.floor(Math.random()*10000)}`;

if (!GEMINI_WS || !GEMINI_API_KEY) {
  console.error('Set GEMINI_WS_URL and GEMINI_API_KEY in .env');
  process.exit(1);
}

global.RTCPeerConnection = wrtc.RTCPeerConnection;
global.RTCSessionDescription = wrtc.RTCSessionDescription;
global.RTCIceCandidate = wrtc.RTCIceCandidate;

async function getToken(identity) {
  const res = await axios.get(`${TOKEN_SERVER}/token`, { params: { room: ROOM, identity } });
  return res.data;
}

async function run() {
  // 1) connect to LiveKit
  const tokenData = await getToken(AGENT_ID);
  const room = await connect(tokenData.url || process.env.LIVEKIT_URL, tokenData.token, { rtcConfig: {} });
  console.log('Joined LiveKit room', room.name);

  // 2) connect to Gemini Live WS
  const ws = new WebSocket(GEMINI_WS, {
    headers: { Authorization: `Bearer ${GEMINI_API_KEY}` }
  });

  ws.on('open', () => {
    console.log('Connected to Gemini Live WS');
    // Optionally send any session config
    // ws.send(JSON.stringify({ type: 'session_config', ... }));
  });

  ws.on('message', async (msg) => {
    // Expect messages containing audio output as base64. Adapt to actual Gemini format.
    try {
      const packet = JSON.parse(msg.toString());
      if (packet.type === 'audio_output' && packet.data) {
        const audioB64 = packet.data;
        const buf = Buffer.from(audioB64, 'base64');
        // Save to temporary file and create a LocalAudioTrack that plays it into the room.
        const tmp = `/tmp/gemini_out_${Date.now()}.wav`;
        fs.writeFileSync(tmp, buf);
        // Create a LocalAudioTrack from file via RTCPeerConnection trick (Node) is non-trivial.
        // Instead, for prototyping, we write file to disk for manual verification.
        console.log('Saved agent audio to', tmp);
      } else {
        console.log('Gemini event:', packet.type || 'unknown');
      }
    } catch (e) {
      console.warn('Non-JSON from Gemini or parse error:', e.message);
    }
  });

  ws.on('close', () => console.log('Gemini WS closed'));
  ws.on('error', (e) => console.error('Gemini WS error', e.message));

  // 3) subscribe to participant tracks
  room.on('participantConnected', participant => {
    console.log('Participant connected:', participant.identity);
  });

  room.participants.forEach(p => {
    console.log('Existing participant:', p.identity);
  });

  room.on('trackSubscribed', (track, publication, participant) => {
    if (track.kind === 'audio') {
      console.log('Subscribed to audio track from', participant.identity);
      // In Node, livekit-client's audio track does not provide a simple PCM frame callback.
      // But you can attach a TransformStream to receive Opus packets if available.
      // As a practical approach, we create an audio receiver pipeline using track.mediaStreamTrack
      // when available or use server-side WebRTC features.
      try {
        const mediaStreamTrack = track.mediaStreamTrack;
        if (!mediaStreamTrack) {
          console.warn('No mediaStreamTrack available in Node environment for this track.');
          return;
        }

        // Use prism-media to transcode the incoming RTP/Opus to PCM16 via ffmpeg spawn.
        // NOTE: This requires capturing raw RTP which livekit-client may not expose.
        // We'll show a conceptual pipeline:
        const opusToPcm = new prism.FFmpeg({
          args: [
            '-f', 'opus',
            '-i', 'pipe:0',
            '-ar', '16000',
            '-ac', '1',
            '-f', 'wav',
            'pipe:1'
          ]
        });

        // In many Node setups, you will not receive raw opus bytes directly from the track object.
        // If you can access the track's reader/stream of chunks, pipe them to opusToPcm.
        // Example placeholder:
        // track.on('data', chunk => opusToPcm.write(chunk));

        opusToPcm.on('data', chunk => {
          // PCM chunk from user; send to Gemini as base64
          const b64 = chunk.toString('base64');
          const message = { type: 'audio_input', encoding: 'wav64', data: b64 };
          ws.send(JSON.stringify(message));
        });

        opusToPcm.on('error', err => console.error('Transcode error', err));

        console.log('Audio pipeline established (conceptual).');
      } catch (err) {
        console.error('Error establishing audio pipeline:', err.message);
      }
    }
  });

  // 4) simple demo flow: periodically send a text query with RAG to Gemini
  async function sendTextWithRAG(q) {
    try {
      const r = await axios.post(`${process.env.RAG_URL || 'http://localhost:8000'}/query`, { q, topK: 3 });
      const snippets = r.data.snippets || [];
      const context = snippets.map((s,i)=>`${i+1}. ${s.text}`).join('\n');

      const systemMsg = { type: 'system_prompt', text: `Context snippets:\n${context}` };
      ws.send(JSON.stringify(systemMsg));

      const userMsg = { type: 'user_text', text: q };
      ws.send(JSON.stringify(userMsg));
    } catch (e) {
      console.error('RAG error', e.message);
    }
  }

  // Demo: call after 10s
  setTimeout(() => sendTextWithRAG('When will my order arrive?'), 10000);
}

run().catch(e => {
  console.error('Agent error', e);
  process.exit(1);
});
