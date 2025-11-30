require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { AccessToken, VideoGrant } = require('livekit-server-sdk');

const app = express();
app.use(cors());
app.use(express.json());

const LIVEKIT_URL = process.env.LIVEKIT_URL;
const LIVEKIT_API_KEY = process.env.LIVEKIT_API_KEY;
const LIVEKIT_API_SECRET = process.env.LIVEKIT_API_SECRET;
const PORT = process.env.PORT_TOKEN_SERVER || 3000;

if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET) {
  console.error('Missing LIVEKIT_API_KEY / LIVEKIT_API_SECRET in .env');
  process.exit(1);
}

app.get('/token', (req, res) => {
  const room = req.query.room || process.env.LIVEKIT_ROOM || 'demo-room';
  const identity = req.query.identity || `id-${Math.floor(Math.random()*10000)}`;

  const at = new AccessToken(LIVEKIT_API_KEY, LIVEKIT_API_SECRET, { identity });
  at.addGrant(new VideoGrant({ room }));
  const token = at.toJwt();

  res.json({ token, url: LIVEKIT_URL, identity, room });
});

app.listen(PORT, () => {
  console.log(`Token server running at http://localhost:${PORT}`);
});
