import React, { useState } from 'react';
import { supabase } from '../lib/supabase';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setError(error.message);
    setLoading(false);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setError(error.message);
    else setError("Check your email for login link!");
    setLoading(false);
  };

  return (
    <div className="auth-container" style={{maxWidth: '400px', margin: '0 auto', background: 'var(--bg-card)', padding: '2rem', borderRadius: '12px', marginTop: '10vh'}}>
      <h2>Welcome Back</h2>
      {error && <p style={{color: 'var(--danger)'}}>{error}</p>}
      <form style={{display: 'flex', flexDirection: 'column', gap: '1rem'}}>
        <input 
          type="email" 
          placeholder="Email address" 
          value={email} 
          onChange={(e) => setEmail(e.target.value)}
          style={{padding: '0.8rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white'}}
        />
        <input 
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={(e) => setPassword(e.target.value)}
          style={{padding: '0.8rem', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white'}}
        />
        <div style={{display: 'flex', gap: '1rem', marginTop: '1rem'}}>
          <button onClick={handleLogin} disabled={loading} style={{flex: 1, padding: '0.8rem', borderRadius: '6px', background: 'var(--primary)', color: 'white', border: 'none', cursor: 'pointer'}}>
            {loading ? 'Processing...' : 'Login'}
          </button>
          <button onClick={handleSignup} disabled={loading} style={{flex: 1, padding: '0.8rem', borderRadius: '6px', background: 'transparent', color: 'white', border: '1px solid var(--primary)', cursor: 'pointer'}}>
            Sign Up
          </button>
        </div>
      </form>
    </div>
  );
}
