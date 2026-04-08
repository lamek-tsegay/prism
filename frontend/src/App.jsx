// Prism — emotion detection + Spotify recommendations
import { useEffect, useRef, useState, useCallback } from 'react'
import * as faceapi from '@vladmandic/face-api'
import * as Tone from 'tone'
import './App.css'

const API_URL = 'http://localhost:5000/api/chords'

const CHORD_NOTES = {
  'C':  ['C4', 'E4', 'G4'],
  'G':  ['G3', 'B3', 'D4'],
  'Am': ['A3', 'C4', 'E4'],
  'F':  ['F3', 'A3', 'C4'],
  'Dm': ['D4', 'F4', 'A4'],
  'Bb': ['A#3', 'D4', 'F4'],
  'Gm': ['G3', 'A#3', 'D4'],
  'A':  ['A3', 'C#4', 'E4'],
  'E':  ['E3', 'G#3', 'B3'],
  'E7': ['E3', 'G#3', 'B3', 'D4'],
  'Eb': ['D#3', 'G3', 'A#3'],
  'F#': ['F#3', 'A#3', 'C#4'],
}

const EMOTION_EMOJI = {
  happy: '😄', sad: '😢', angry: '😠',
  surprised: '😲', fearful: '😨', disgusted: '🤢', neutral: '😐'
}

const EMOTION_SEARCH = {
  happy:     'happy upbeat feel good',
  sad:       'sad emotional heartbreak',
  angry:     'angry intense rage',
  surprised: 'energetic hype unexpected',
  fearful:   'dark eerie atmospheric',
  disgusted: 'gritty raw punk',
  neutral:   'chill indie mellow',
}

const getSpotifyToken = async () => {
  const clientId = import.meta.env.VITE_SPOTIFY_CLIENT_ID
  const clientSecret = import.meta.env.VITE_SPOTIFY_CLIENT_SECRET
  const encoded = btoa(`${clientId}:${clientSecret}`)
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${encoded}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  })
  const data = await res.json()
  return data.access_token
}

const fetchRecommendations = async (emotion, token) => {
  const query = EMOTION_SEARCH[emotion] || 'chill'
  const params = new URLSearchParams({
    q: query,
    type: 'track',
    limit: 5,
  })
  const res = await fetch(`https://api.spotify.com/v1/search?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = await res.json()
  return data.tracks?.items || []
}

export default function App() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const intervalRef = useRef(null)
  const synthRef = useRef(null)
  const spotifyTokenRef = useRef(null)

  const [modelsLoaded, setModelsLoaded] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [emotion, setEmotion] = useState(null)
  const [chordData, setChordData] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [status, setStatus] = useState('Loading face models...')
  const [tracks, setTracks] = useState([])

  useEffect(() => {
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model'
    Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
    ])
      .then(async () => {
        setModelsLoaded(true)
        setStatus('Models ready. Start camera to begin.')
        try {
          spotifyTokenRef.current = await getSpotifyToken()
        } catch {
          console.warn('Spotify token failed — check your .env keys')
        }
      })
      .catch(() => setStatus('Failed to load models. Check your connection.'))
  }, [])

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      videoRef.current.srcObject = stream
      videoRef.current.play()
      setStreaming(true)
      setStatus('Camera active. Detecting emotion...')
    } catch {
      setStatus('Camera access denied.')
    }
  }

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject
    stream?.getTracks().forEach(t => t.stop())
    videoRef.current.srcObject = null
    clearInterval(intervalRef.current)
    setStreaming(false)
    setEmotion(null)
    setChordData(null)
    setTracks([])
    setStatus('Camera stopped.')
  }

  const detectEmotion = useCallback(async () => {
    if (!videoRef.current || !modelsLoaded) return
    const detections = await faceapi
      .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions())
      .withFaceExpressions()
    if (!detections) return

    const topEmotion = Object.entries(detections.expressions).reduce((a, b) =>
      a[1] > b[1] ? a : b
    )[0]

    if (topEmotion === emotion) return
    setEmotion(topEmotion)
    setTracks([])

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emotion: topEmotion }),
      })
      setChordData(await res.json())
    } catch {
      setStatus('Backend unreachable. Is the C# API running?')
    }

    try {
      if (!spotifyTokenRef.current) spotifyTokenRef.current = await getSpotifyToken()
      setTracks(await fetchRecommendations(topEmotion, spotifyTokenRef.current))
    } catch {
      console.warn('Spotify recommendations failed')
    }
  }, [modelsLoaded, emotion])

  useEffect(() => {
    if (streaming) intervalRef.current = setInterval(detectEmotion, 2000)
    return () => clearInterval(intervalRef.current)
  }, [streaming, detectEmotion])

  const playChords = async () => {
    if (!chordData || playing) return
    await Tone.start()
    setPlaying(true)
    const synth = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.1, decay: 0.3, sustain: 0.6, release: 1.2 },
    }).toDestination()
    synthRef.current = synth
    const chordDuration = (60 / chordData.tempo) * 2
    chordData.chords.forEach((chordName, i) => {
      const notes = CHORD_NOTES[chordName] || ['C4', 'E4', 'G4']
      synth.triggerAttackRelease(notes, chordDuration * 0.9, Tone.now() + i * chordDuration)
    })
    setTimeout(() => setPlaying(false), chordData.chords.length * chordDuration * 1000 + 500)
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="logo">PRISM</h1>
        <p className="tagline">your face · your sound</p>
      </header>

      <main className="main">
        <div className="camera-container">
          <video ref={videoRef} className="video" muted playsInline />
          <canvas ref={canvasRef} className="canvas" />
          {!streaming && (
            <div className="camera-overlay"><span>{status}</span></div>
          )}
        </div>

        <div className="controls">
          {!streaming ? (
            <button className="btn btn-primary" onClick={startCamera} disabled={!modelsLoaded}>
              {modelsLoaded ? 'Start Camera' : 'Loading Models...'}
            </button>
          ) : (
            <button className="btn btn-danger" onClick={stopCamera}>Stop Camera</button>
          )}
        </div>

        {chordData && (
          <div className="result">
            <div className="emotion-badge">
              <span className="emoji">{EMOTION_EMOJI[emotion] || '🎵'}</span>
              <span className="emotion-label">{emotion}</span>
            </div>

            <div className="chord-info">
              <p className="scale">{chordData.scale} · {chordData.tempo} BPM</p>
              <div className="chords">
                {chordData.chords.map((c, i) => (
                  <span key={i} className="chord">{c}</span>
                ))}
              </div>
              <p className="description">{chordData.description}</p>
            </div>

            <button
              className={`btn btn-play ${playing ? 'playing' : ''}`}
              onClick={playChords}
              disabled={playing}
            >
              {playing ? '♪ Playing...' : '▶ Play Progression'}
            </button>

            {tracks.length > 0 && (
              <div className="recommendations">
                <p className="rec-label">Spotify picks for your mood</p>
                {tracks.map(track => (
                  <a
                    key={track.id}
                    href={track.external_urls.spotify}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="track"
                  >
                    {track.album?.images?.[2]?.url && (
                      <img src={track.album.images[2].url} alt={track.name} className="track-img" />
                    )}
                    <div className="track-info">
                      <span className="track-name">{track.name}</span>
                      <span className="track-artist">{track.artists.map(a => a.name).join(', ')}</span>
                    </div>
                    <span className="track-arrow">↗</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        )}

        {streaming && !chordData && <p className="waiting">Waiting for a face...</p>}
      </main>
    </div>
  )
}