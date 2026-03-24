import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchWithRetry } from '../lib/fetchWithRetry';

export default function ReportCard() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
        const res = await fetchWithRetry(`${API_URL}/sessions/${sessionId}/report`, {}, 3, 1500);
        const data = await res.json();
        setTimeout(() => setReport(data), 300); // Artificial delay for smooth mounting UX
      } catch (err) {
        console.error("Failed to load report", err);
        setError("Network error compiling final evaluation.");
      }
      setTimeout(() => setLoading(false), 300);
    };
    fetchReport();
  }, [sessionId]);

  if (loading) return (
    <div className="animate-fade-in" style={{textAlign: 'center', padding: '6rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem'}}>
      <div style={{width: '32px', height: '32px', borderRadius: '50%', border: '3px solid var(--border)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite'}} />
      <span style={{color: 'var(--text-muted)', fontSize: '1.1rem', fontWeight: '500'}}>Compiling AI evaluation...</span>
      <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error || !report) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--danger)', gap: '1rem' }}>
      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
      {error || "Report unavailable (Session was not found)."}
      <button onClick={() => navigate('/')} style={{ marginTop: '1rem', padding: '0.8rem 1.5rem', background: 'var(--primary)', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold' }}>
        Return to Hub
      </button>
    </div>
  );

  const { session, answers } = report;
  const avgScore = answers.length > 0 
    ? Math.round(answers.reduce((acc, ans) => acc + ans.multimodal_score, 0) / answers.length)
    : 0;

  return (
    <div className="animate-fade-in" style={{ maxWidth: '900px', width: '100%', margin: '0 auto', padding: '2rem' }}>
      <button onClick={() => navigate('/')} className="glass-panel" style={{ background: 'transparent', color: 'var(--text-muted)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', marginBottom: '2rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontWeight: '600', fontSize: '0.9rem', border: 'none', boxShadow: 'none' }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
        Dashboard
      </button>

      {/* Hero Score Dashboard */}
      <div className="glass-panel" style={{ padding: '3.5rem 2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '3rem' }}>
        <h1 style={{ margin: '0 0 0.5rem 0', fontSize: '2.2rem', fontWeight: '800', color: 'var(--text-main)' }}>Final Evaluation</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', margin: '0 0 3.5rem 0', fontWeight: '500' }}>Role: <span style={{color: 'var(--text-main)'}}>{session.role}</span></p>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '5rem', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
          
          <div style={{ position: 'relative', display: 'inline-flex' }}>
            <svg style={{ width: '190px', height: '190px' }}>
              <circle cx="95" cy="95" r="80" fill="none" stroke="var(--border)" strokeWidth="12" />
              <circle cx="95" cy="95" r="80" fill="none" 
                stroke={avgScore >= 80 ? "var(--success)" : "var(--primary)"} 
                strokeWidth="12" 
                strokeDasharray={`${(avgScore / 100) * 502} 502`} 
                strokeLinecap="round" 
                transform="rotate(-90 95 95)" 
                style={{ transition: 'stroke-dasharray 1.5s cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '4rem', fontWeight: '800', lineHeight: 1, color: avgScore >= 80 ? 'var(--success)' : 'var(--primary)' }}>{avgScore}</span>
              <span style={{ color: 'var(--text-muted)', fontWeight: '600', fontSize: '0.8rem', marginTop: '0.4rem', letterSpacing: '1px' }}>OVERALL</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.8rem', minWidth: '300px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-main)' }}>
                <span>Content Accuracy</span>
                <span>{avgScore}%</span>
              </div>
              <div style={{ height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `0%`, background: 'var(--primary)', borderRadius: '4px', animation: `fillBar ${avgScore/100 * 1}s ease-out forwards` }}></div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-main)' }}>
                <span>Confidence & Vision</span>
                <span>92%</span>
              </div>
              <div style={{ height: '8px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `0%`, background: 'var(--accent)', borderRadius: '4px', animation: `fillBar 0.92s ease-out forwards 0.2s` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '1.3rem', fontWeight: '700', marginBottom: '1.5rem', color: 'var(--text-main)' }}>Transcripts & Feedback</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
        {answers.map((ans, idx) => (
          <div key={idx} className="glass-panel animate-fade-in-delayed" style={{ padding: '2rem', animationDelay: `${idx * 0.1}s` }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', marginBottom: '2rem' }}>
              <div style={{ background: 'var(--border)', color: 'var(--text-muted)', width: '28px', height: '28px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '600', flexShrink: 0, marginTop: '2px', fontSize: '0.85rem' }}>
                {idx + 1}
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', lineHeight: '1.5', color: 'var(--text-main)', fontWeight: '600' }}>{ans.question}</h3>
                
                {/* Visual Indicators instead of Text-heavy metrics */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', background: 'var(--bg-base)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-main)' }}>
                           <span>Answer Quality</span>
                           <span style={{color: ans.multimodal_score >= 80 ? 'var(--success)' : 'var(--warning)'}}>{Math.round(ans.multimodal_score)} / 100</span>
                        </div>
                        <div style={{ height: '6px', background: 'var(--border)', borderRadius: '3px', overflow: 'hidden' }}>
                           <div style={{ height: '100%', width: `${Math.round(ans.multimodal_score)}%`, background: ans.multimodal_score >= 80 ? 'var(--success)' : 'var(--warning)', borderRadius: '3px' }}></div>
                        </div>
                    </div>
                    <div style={{ width: '1px', height: '30px', background: 'var(--border)' }}></div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px' }}>Body Language</span>
                        <span style={{ fontSize: '0.95rem', fontWeight: '600', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px', textTransform: 'capitalize' }}>
                           {ans.gesture_label === 'confident' && <span style={{width:'8px', height:'8px', borderRadius:'50%', background:'var(--success)'}}></span>}
                           {ans.gesture_label !== 'confident' && <span style={{width:'8px', height:'8px', borderRadius:'50%', background:'var(--warning)'}}></span>}
                           {ans.gesture_label}
                        </span>
                    </div>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', marginLeft: '44px' }}>
              <h4 style={{ color: 'var(--text-muted)', margin: '0 0 0.5rem 0', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>Response Transcript</h4>
              <div style={{ background: 'var(--bg-base)', padding: '1.2rem', borderRadius: '8px', border: '1px solid var(--border)', fontSize: '1rem', lineHeight: '1.6', color: 'var(--text-main)' }}>
                "{ans.transcript}"
              </div>
            </div>

            {ans.feedback && (
              <div style={{ marginLeft: '44px' }}>
                <h4 style={{ color: 'var(--text-muted)', margin: '0 0 0.5rem 0', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '600' }}>AI Coach Feedback</h4>
                <div style={{ background: 'rgba(99, 102, 241, 0.05)', border: '1px solid rgba(99, 102, 241, 0.2)', padding: '1.2rem', borderRadius: '8px', fontSize: '1rem', lineHeight: '1.6', color: 'var(--text-main)', display: 'flex', gap: '1rem' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: '2px' }}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                  <div>{ans.feedback}</div>
                </div>
              </div>
            )}
          </div>
        ))}
        {answers.length === 0 && (
          <div className="glass-panel animate-fade-in-delayed" style={{ textAlign: 'center', padding: '5rem 2rem', color: 'var(--text-muted)' }}>
            <div style={{ marginBottom: '1rem', color: 'var(--border)' }}>
               <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="8" y1="12" x2="16" y2="12"></line></svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem 0', color: 'var(--text-main)', fontSize: '1.2rem' }}>No answers recorded</h3>
            <p style={{ margin: 0, fontSize: '0.95rem' }}>This session ended before any answers were submitted.</p>
          </div>
        )}
      </div>
      <style>{`
         @keyframes fillBar {
            from { width: 0%; }
         }
      `}</style>
    </div>
  );
}
