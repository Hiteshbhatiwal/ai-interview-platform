import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { supabase } from './lib/supabase';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import InterviewSession from './pages/InterviewSession';
import ReportCard from './pages/ReportCard';
import './index.css';

function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) return <div style={{padding: '2rem', textAlign: 'center'}}>Loading...</div>;

  return (
    <Router>
      <div className="layout">
        <header>
          <h1>AI Video Interview Platform</h1>
        </header>
        <main>
          <Routes>
            <Route 
              path="/" 
              element={session ? <Dashboard /> : <Navigate to="/auth" />} 
            />
            <Route 
              path="/auth" 
              element={!session ? <Auth /> : <Navigate to="/" />} 
            />
            <Route 
              path="/session/:sessionId" 
              element={session ? <InterviewSession /> : <Navigate to="/auth" />} 
            />
            <Route 
              path="/report/:sessionId" 
              element={session ? <ReportCard /> : <Navigate to="/auth" />} 
            />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;

