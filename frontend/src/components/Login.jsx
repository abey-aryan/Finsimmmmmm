import React, { useState } from 'react';
import { apiCall } from '../App';

export default function Login({ onLogin, onRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email || !password) { setError('Please fill all fields.'); return; }
    setLoading(true);
    setError('');
    try {
      const form = new URLSearchParams();
      form.append('username', email);
      form.append('password', password);
      const data = await fetch('http://localhost:8000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form,
      }).then(r => r.ok ? r.json() : r.json().then(e => Promise.reject(e)));
      onLogin(data.access_token, { id: data.user_id, name: data.name });
    } catch (e) {
      setError(e.detail || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card fade-in">
        <div className="auth-logo">BANDERSNATCH</div>
        <div className="auth-tagline">// behavioral finance simulator</div>

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-subtitle">Sign in to continue your financial simulation</p>

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            className="form-input"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          />
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input
            className="form-input"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          />
        </div>

        {error && <div className="error-msg">{error}</div>}

        <button
          className="btn btn-primary mt-16"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? <span className="spinner" /> : 'Enter the Simulation →'}
        </button>

        <div className="separator" />

        <div className="text-center">
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No account?{' '}
          </span>
          <button className="link" onClick={onRegister}>Create one</button>
        </div>
      </div>
    </div>
  );
}
