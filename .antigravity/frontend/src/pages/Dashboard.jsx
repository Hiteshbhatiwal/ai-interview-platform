import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { fetchWithRetry } from '../lib/fetchWithRetry';

export default function Dashboard() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingSession, setCreatingSession] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const getUserId = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) return user.id;
    let anonId = localStorage.getItem("anon_session_id");
    if (!anonId) {
       anonId = "anon-" + Math.random().toString(36).substr(2, 9);
       localStorage.setItem("anon_session_id", anonId);
    }
    return anonId;
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const userId = await getUserId();
      const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      const res = await fetchWithRetry(`${API_URL}/sessions?user_id=${userId}`);
      const data = await res.json();
      setSessions(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const startNewSession = async () => {
    const userId = await getUserId();
    const role = prompt("Enter the role you are interviewing for (e.g. Software Engineer):", "Software Engineer");
    if (!role) return;

    setCreatingSession(true);
    setError(null);
    try {
      const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
      const res = await fetchWithRetry(`${API_URL}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, role })
      }, 3, 2000);
      const data = await res.json();
      navigate(`/session/${data.session_id}`, { state: { firstQuestion: data.first_question, role } });
    } catch (err) {
      console.error("Error creating session:", err);
      setError("Backend is unreachable or timed out during wake up. Please try again.");
    } finally {
      setCreatingSession(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const isLocalApi = !import.meta.env.VITE_API_URL || import.meta.env.VITE_API_URL.includes("127.0.0.1");

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1000px', width: '100%', margin: '0 auto', padding: '1rem' }}>
      {isLocalApi && (
        <div style={{ background: '#F59E0B', color: 'black', padding: '0.6rem', textAlign: 'center', fontWeight: 'bold', borderRadius: '8px', marginBottom: '2rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
          Running in Offline Mock Database Demo-Mode
        </div>
      )}

      {error && (
        <div style={{ background: 'var(--danger)', color: 'white', padding: '1.2rem', borderRadius: '12px', marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem', fontWeight: '500' }}>
          <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', margin: '0 0 0.5rem 0', fontWeight: '700', color: 'var(--text-main)' }}>Interviews</h2>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>Review your past sessions and track your progress over time.</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button onClick={handleLogout} style={{ background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border)', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}>
            Logout
          </button>
          <button disabled={creatingSession} onClick={startNewSession} style={{ background: 'var(--primary)', color: 'white', border: 'none', padding: '0.6rem 1.2rem', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: creatingSession ? 0.7 : 1 }}>
            {creatingSession ? (
              <>
                <div style={{width: '16px', height: '16px', borderRadius: '50%', border: '2px solid white', borderTopColor: 'transparent', animation: 'spin 1s linear infinite'}} />
                Waking Server...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
                Start Interview
              </>
            )}
          </button>
        </div>
      </div>
      
      {loading ? (
        <div className="animate-fade-in-delayed" style={{textAlign: 'center', color: 'var(--text-muted)', padding: '4rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem'}}>
           <div style={{width: '24px', height: '24px', borderRadius: '50%', border: '2px solid var(--border)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite'}} />
           Loading sessions...
           <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
      ) : (
        sessions.length === 0 ? (
          <div className="glass-panel animate-fade-in-delayed" style={{ padding: '5rem 3rem', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ background: 'rgba(99, 102, 241, 0.1)', padding: '1.5rem', borderRadius: '50%', marginBottom: '1.5rem', color: 'var(--primary)' }}>
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </div>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.4rem', color: 'var(--text-main)', fontWeight: '600' }}>Welcome to your Hub!</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', marginBottom: '2rem', maxWidth: '400px', lineHeight: '1.5' }}>You haven't completed any interviews yet. Start a new session to begin gathering AI-driven feedback.</p>
            <button disabled={creatingSession} onClick={startNewSession} style={{ background: 'var(--primary)', color: 'white', border: 'none', padding: '0.8rem 1.8rem', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem', opacity: creatingSession ? 0.7 : 1 }}>
                {creatingSession ? 'Waking Server...' : 'Start First Interview'}
            </button>
          </div>
        ) : (
          <div className="animate-fade-in-delayed" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {sessions.map((session, i) => (
               <div 
                className="glass-panel"
                key={session.id} 
                onClick={() => navigate(`/report/${session.id}`)}
                style={{ 
                  padding: '1.5rem',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '1.2rem',
                  animationDelay: `${i * 0.05}s`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '600', color: 'var(--text-main)' }}>{session.role}</h3>
                  <div style={{ 
                    background: session.overall_score >= 80 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(245, 158, 11, 0.15)',
                    color: session.overall_score >= 80 ? 'var(--success)' : 'var(--warning)',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '6px',
                    fontWeight: '700',
                    fontSize: '0.85rem'
                  }}>
                    {session.overall_score || 'N/A'}
                  </div>
                </div>
                
                <div style={{ width: '100%', height: '4px', background: 'var(--border)', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ width: `${session.overall_score || 0}%`, height: '100%', background: session.overall_score >= 80 ? 'var(--success)' : 'var(--warning)', borderRadius: '2px' }} />
                </div>

                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: '500' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                  {new Date(session.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
