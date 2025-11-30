import React, { useState } from 'react';
import axios from 'axios';
import { connect, createLocalAudioTrack } from 'livekit-client';

export default function App() {
  const [connected, setConnected] = useState(false);
  const [log, setLog] = useState([]);

  function addLog(s) { setLog(l => [...l, `${new Date().toLocaleTimeString()}: ${s}`]); }

  async function joinRoom() {
    try {
      const resp = await axios.get('http://localhost:3000/token', { params: { room: 'demo-room', identity: 'frontend-user' }});
      const { token, url } = resp.data;
      addLog('Got token');
      const room = await connect(url, token);
      addLog('Connected to room');
      const track = await createLocalAudioTrack();
      await room.localParticipant.publishTrack(track);
      addLog('Published local mic');

      room.on('trackSubscribed', (track, publication, participant) => {
        if (track.kind === 'audio') {
          try {
            track.play();
            addLog('Playing remote audio from ' + participant.identity);
          } catch (e) {
            addLog('play() failed: ' + e.message);
          }
        }
      });

      setConnected(true);
    } catch (err) {
      addLog('Join failed: ' + err.message);
    }
  }

  return (
    <div style={{padding:20,fontFamily:'sans-serif'}}>
      <h2>LiveKit + Gemini Live Voice Agent</h2>
      {!connected ? <button onClick={joinRoom}>Join Room & Talk</button> : <div>Connected — speak.</div>}
      <div style={{marginTop:20}}>
        <h4>Logs</h4>
        <div style={{height:200,overflow:'auto',background:'#f7f7f7',padding:8}}>
          {log.map((l,i)=><div key={i}>{l}</div>)}
        </div>
      </div>
    </div>
  ); }