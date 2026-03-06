import React, { useState } from 'react';
import { apiCall } from '../App';

export default function Register({ onRegister, onLogin }) {
  const [form, setForm] = useState({
    name: '', email: '', password: '', age: '', experience_level: 'beginner'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.password || !form.age) {
      setError('All fields are required.'); return;
    }
    if (parseInt(form.age) < 13) {
      setError('You must be at least 13 years old.'); return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await apiCall('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ ...form, age: parseInt(form.age) }),
      });
      onRegister(data.access_token, { id: data.user_id, name: data.name });
    } catch (e) {
      setError(e.detail || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card fade-in">
        <div className="auth-logo">BANDERSNATCH</div>
        <div className="auth-tagline">// behavioral finance simulator</div>

        <h1 className="auth-title">Create account</h1>
        <p className="auth-subtitle">Begin your financial simulation journey</p>

        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input className="form-input" placeholder="Alex Morgan" value={form.name} onChange={update('name')} />
        </div>

        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input className="form-input" type="email" placeholder="you@example.com" value={form.email} onChange={update('email')} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Age</label>
            <input className="form-input" type="number" placeholder="25" min="13" value={form.age} onChange={update('age')} />
          </div>
          <div className="form-group">
            <label className="form-label">Experience</label>
            <select className="form-select" value={form.experience_level} onChange={update('experience_level')}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-input" type="password" placeholder="Min. 8 characters" value={form.password} onChange={update('password')} />
        </div>

        {error && <div className="error-msg">{error}</div>}

        <button className="btn btn-primary mt-8" onClick={handleSubmit} disabled={loading}>
          {loading ? <span className="spinner" /> : 'Start Simulation →'}
        </button>

        <div className="separator" />
        <div className="text-center">
          <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Have an account? </span>
          <button className="link" onClick={onLogin}>Sign in</button>
        </div>
      </div>
    </div>
  );
}
