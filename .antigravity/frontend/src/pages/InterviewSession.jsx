import React, { useEffect, useRef, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { initializeMediaPipe, extractLandmarks } from '../lib/mediapipe';
import { fetchWithRetry } from '../lib/fetchWithRetry';

export default function InterviewSession() {
  const { sessionId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [question, setQuestion] = useState(location.state?.firstQuestion || "Tell me about yourself.");
  
  const videoRef = useRef(null);
  const wsRef = useRef(null);
  const recognitionRef = useRef(null);
  const frameIdRef = useRef(null);
  
  const [transcript, setTranscript] = useState("");
  const [isRecording, setIsRecording] = useState(true);
  const [visionScore, setVisionScore] = useState(100);
  const [gestureLabel, setGestureLabel] = useState("idle");
  const [wordCount, setWordCount] = useState(0);
  const [fillerWords, setFillerWords] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch (err) {
        console.error("Webcam issue:", err);
      }
    };
    const setupVision = async () => await initializeMediaPipe();
    const setupWS = () => {
      const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      const WS_URL = API_URL.replace(/^http/, 'ws');
      wsRef.current = new WebSocket(`${WS_URL}/ws/session/${sessionId}`);
      wsRef.current.onmessage = (event) => {
        const payload = JSON.parse(event.data);
        if (payload.type === 'vision_feedback') {
          setVisionScore(payload.data.vision_score);
          setGestureLabel(payload.data.gesture_label);
        } else if (payload.type === 'transcript_feedback') {
          setWordCount(payload.data.features.word_count);
          setFillerWords(payload.data.features.filler_words);
        }
      };
    };
    const setupSpeech = () => {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.onresult = (e) => {
          let current = "";
          for (let i = e.resultIndex; i < e.results.length; i++) {
            current += e.results[i][0].transcript;
          }
          setTranscript(current);
          if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ type: 'transcript', data: current }));
          }
        };
        recognitionRef.current.start();
      }
    };

    startWebcam();
    setupVision();
    setupWS();
    setupSpeech();

    const processFrame = () => {
      if (videoRef.current && videoRef.current.readyState >= 2 && wsRef.current?.readyState === WebSocket.OPEN) {
        const landmarks = extractLandmarks(videoRef.current, performance.now());
        if (landmarks) wsRef.current.send(JSON.stringify({ type: 'landmarks', data: landmarks }));
      }
      setTimeout(() => { frameIdRef.current = requestAnimationFrame(processFrame); }, 1000);
    };
    frameIdRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (frameIdRef.current) cancelAnimationFrame(frameIdRef.current);
      if (wsRef.current) wsRef.current.close();
      if (recognitionRef.current) recognitionRef.current.stop();
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, [sessionId]);

  const submitAnswer = async () => {
    setSubmitting(true);
    setError(null);
    if (recognitionRef.current) recognitionRef.current.stop();
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      const res = await fetchWithRetry(`${API_URL}/sessions/${sessionId}/answer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, transcript: transcript || "No audio detected", vision_score: visionScore, gesture_label: gestureLabel })
      }, 2, 1000);
      const data = await res.json();
      setTranscript("");
      setQuestion(data.next_question);
      if (recognitionRef.current) recognitionRef.current.start();
    } catch (err) {
      console.error("Submission failed:", err);
      setError("Analysis dropped. Network timeout.");
    }
    setSubmitting(false);
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', gap: '2rem', minHeight: 'calc(100vh - 120px)', width: '100%', maxWidth: '1400px', margin: '0 auto', flexWrap: 'wrap' }}>
      
      {/* LEFT: Video & Real-time Feedback */}
      <div className="animate-fade-in-delayed" style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: '400px' }}>

        {error && (
            <div style={{ background: 'var(--danger)', color: 'white', padding: '1rem', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '0.8rem', fontWeight: '500', marginBottom: '-0.5rem' }}>
              ⚠️ {error}
            </div>
        )}

        <div className="glass-panel" style={{ position: 'relative', overflow: 'hidden', flex: '1', minHeight: '400px', background: '#000', padding: 0 }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          
          <div style={{ position: 'absolute', top: '16px', right: '16px', display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(15, 23, 42, 0.8)', padding: '0.4rem 0.8rem', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-main)', backdropFilter: 'blur(8px)' }}>
            <div className="live-dot" /> LIVE
          </div>

          <div style={{ position: 'absolute', top: '16px', left: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.4rem 0.8rem', borderRadius: '8px', fontSize: '0.85rem', color: visionScore > 75 ? 'var(--success)' : 'var(--warning)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', transition: 'color 0.3s ease' }}>
              <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }}></div>
              Vision: {visionScore}
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.4rem 0.8rem', borderRadius: '8px', fontSize: '0.85rem', textTransform: 'capitalize', fontWeight: '500', color: 'var(--text-main)' }}>
              Pose: <span style={{ color: 'var(--text-muted)', marginLeft: '4px' }}>{gestureLabel}</span>
            </div>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.4rem 0.8rem', borderRadius: '8px', fontSize: '0.85rem', color: 'var(--text-main)', display: 'flex', alignItems: 'center', fontWeight: '500' }}>
              <span style={{color: 'var(--text-muted)', marginRight: '4px'}}>Words:</span> {wordCount} 
              <span style={{color: 'var(--border)', margin: '0 8px'}}>|</span> 
              <span style={{color: 'var(--text-muted)', marginRight: '4px'}}>Fillers:</span> {fillerWords}
            </div>
          </div>
          
          <div style={{ position: 'absolute', bottom: '16px', left: '0', width: '100%', display: 'flex', justifyContent: 'center' }}>
            <div style={{ background: isRecording ? 'var(--bg-card)' : 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-main)', padding: '0.4rem 1rem', borderRadius: '8px', fontSize: '0.85rem', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.6rem', transition: 'opacity 0.3s ease' }}>
              {isRecording ? <div style={{width: '6px', height: '6px', background: 'var(--success)', borderRadius: '50%'}} /> : <div style={{width: '6px', height: '6px', background: 'var(--warning)', borderRadius: '50%'}} />}
              {isRecording ? 'Mic Active' : 'Mic Paused'}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT: Question & Input Panel */}
      <div className="animate-fade-in-slow" style={{ flex: '1', display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: '400px' }}>
        <div className="glass-panel" style={{ padding: '2rem', flexShrink: 0 }}>
          <div style={{ color: 'var(--primary)', fontWeight: '700', fontSize: '0.8rem', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
            Current Question
          </div>
          <h2 style={{ fontSize: '1.5rem', lineHeight: '1.5', margin: 0, fontWeight: '600', color: 'var(--text-main)' }}>{question}</h2>
        </div>

        <div className="glass-panel" style={{ padding: '2rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: '600', color: 'var(--text-main)' }}>Your Response</h3>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
               <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3H12z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
               Speak natively
            </span>
          </div>
          
          <textarea 
            value={transcript}
            onChange={(e) => {
              const val = e.target.value;
              setTranscript(val);
              if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: 'transcript', data: val }));
              }
            }}
            placeholder="Recording..."
            style={{ width: '100%', flex: 1, background: 'var(--bg-base)', boxSizing: 'border-box', border: '1px solid var(--border)', borderRadius: '8px', padding: '1rem', color: 'var(--text-main)', fontSize: '1rem', lineHeight: '1.6', resize: 'none', outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.2s ease' }}
            onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
          />

          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button 
              onClick={submitAnswer} 
              disabled={submitting}
              style={{ flex: 1, background: 'var(--primary)', color: 'white', border: 'none', padding: '1rem', borderRadius: '8px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.5rem', opacity: submitting ? 0.7 : 1 }}
            >
              {submitting ? (
                <>
                  <div style={{width: '16px', height: '16px', borderRadius: '50%', border: '2px solid white', borderTopColor: 'transparent', animation: 'spin 1s linear infinite'}} />
                  Analyzing...
                </>
              ) : "Submit Answer"}
            </button>
            <button 
              onClick={() => navigate(`/report/${sessionId}`)} 
              style={{ background: 'transparent', color: 'var(--text-main)', border: '1px solid var(--border)', padding: '1rem 1.5rem', borderRadius: '8px', fontSize: '1rem', fontWeight: '600', cursor: 'pointer' }}
            >
              Finish
            </button>
          </div>
        </div>
      </div>
      
    </div>
  );
}
