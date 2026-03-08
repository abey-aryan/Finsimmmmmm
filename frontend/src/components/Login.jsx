import React, { useState, useRef } from 'react';
import LiquidGlass from 'liquid-glass-react';

export default function Login({ onLogin, onRegister }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');
  const containerRef            = useRef(null);

  const handleSubmit = async () => {
    if (!email || !password) { setError('Please fill all fields.'); return; }
    setLoading(true); setError('');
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
    } finally { setLoading(false); }
  };

  return (
    <div ref={containerRef} style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, position: 'relative', overflow: 'hidden',
      background: 'var(--bg-0)',
    }}>
      {/* Ambient orbs */}
      <div style={{ position:'fixed', top:'-20vh', left:'10%', width:'50vw', height:'50vw',
        background:'radial-gradient(circle, rgba(94,179,255,0.09) 0%, transparent 65%)',
        borderRadius:'50%', pointerEvents:'none', animation:'orb-float 12s ease-in-out infinite' }} />
      <div style={{ position:'fixed', bottom:'-15vh', right:'5%', width:'40vw', height:'40vw',
        background:'radial-gradient(circle, rgba(192,132,252,0.07) 0%, transparent 65%)',
        borderRadius:'50%', pointerEvents:'none', animation:'orb-float 16s ease-in-out infinite reverse' }} />

      <style>{`
        @keyframes orb-float {
          0%,100% { transform: translate(0,0) scale(1); }
          33% { transform: translate(3%,2%) scale(1.05); }
          66% { transform: translate(-2%,3%) scale(0.97); }
        }
        @keyframes card-in {
          from { opacity:0; transform:translateY(28px) scale(0.97); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        .auth-input-wrap { position:relative; margin-bottom:18px; }
        .auth-input-label {
          display:block; font-family:'Geist Mono',monospace; font-size:0.62rem;
          color:rgba(255,255,255,0.35); letter-spacing:0.14em; text-transform:uppercase;
          margin-bottom:7px;
        }
        .auth-input {
          width:100%; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.10);
          border-radius:12px; padding:13px 16px; color:#eef2ff;
          font-family:'Geist Mono',monospace; font-size:0.90rem;
          transition:all 180ms ease; outline:none;
          backdrop-filter:blur(8px);
        }
        .auth-input:focus {
          border-color:rgba(94,179,255,0.50);
          background:rgba(255,255,255,0.09);
          box-shadow:0 0 0 3px rgba(94,179,255,0.10), 0 0 20px rgba(94,179,255,0.07);
        }
        .auth-input::placeholder { color:rgba(255,255,255,0.20); }
        .auth-submit {
          width:100%; padding:14px; border-radius:14px; border:1px solid rgba(94,179,255,0.40);
          background:rgba(94,179,255,0.16); color:#7dc9ff;
          font-family:'Cabinet Grotesk',sans-serif; font-size:0.95rem; font-weight:700;
          cursor:pointer; transition:all 180ms ease; letter-spacing:0.02em;
          backdrop-filter:blur(10px); margin-top:6px;
        }
        .auth-submit:hover:not(:disabled) {
          background:rgba(94,179,255,0.26); border-color:rgba(94,179,255,0.65);
          box-shadow:0 0 28px rgba(94,179,255,0.22); transform:translateY(-1px);
        }
        .auth-submit:disabled { opacity:0.4; cursor:not-allowed; }
        .auth-divider { height:1px; background:linear-gradient(90deg,transparent,rgba(255,255,255,0.07),transparent); margin:22px 0; }
        .auth-link { background:none; border:none; color:rgba(94,179,255,0.90); cursor:pointer;
          font-size:0.88rem; font-family:'Cabinet Grotesk',sans-serif; font-weight:600;
          text-decoration:underline; text-underline-offset:3px; transition:color 150ms; }
        .auth-link:hover { color:#7dc9ff; }
        .auth-error {
          background:rgba(255,77,109,0.09); border:1px solid rgba(255,77,109,0.28);
          border-radius:10px; padding:10px 14px; font-size:0.80rem; color:#ff7a94;
          font-family:'Geist Mono',monospace; margin-bottom:16px; line-height:1.5;
        }
      `}</style>

      <LiquidGlass
        mouseContainer={containerRef}
        displacementScale={55}
        blurAmount={0.08}
        saturation={150}
        aberrationIntensity={1.5}
        elasticity={0.25}
        cornerRadius={28}
        padding="0px"
        style={{ width:'100%', maxWidth:420, animation:'card-in 500ms cubic-bezier(0.34,1.56,0.64,1) forwards' }}
      >
        <div style={{ padding:'44px 40px' }}>
          {/* Logo */}
          <div style={{ textAlign:'center', marginBottom:32 }}>
            <div style={{
              fontFamily:"'Cabinet Grotesk',sans-serif", fontSize:'1.55rem', fontWeight:900,
              letterSpacing:'0.40em', textIndent:'0.40em',
              background:'linear-gradient(135deg,#e0f0ff 0%,#7dc9ff 40%,#c084fc 100%)',
              WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent',
              backgroundClip:'text', marginBottom:6,
            }}>BANDERSNATCH</div>
            <div style={{ fontFamily:"'Geist Mono',monospace", fontSize:'0.65rem', color:'rgba(255,255,255,0.28)', letterSpacing:'0.18em' }}>
              // behavioral finance simulator
            </div>
          </div>

          <div style={{ fontFamily:"'Cabinet Grotesk',sans-serif", fontSize:'1.35rem', fontWeight:800, color:'#eef2ff', marginBottom:4 }}>Welcome back</div>
          <div style={{ fontSize:'0.84rem', color:'rgba(255,255,255,0.38)', marginBottom:26, lineHeight:1.5 }}>Sign in to continue your financial simulation</div>

          <div className="auth-input-wrap">
            <label className="auth-input-label">Email Address</label>
            <input className="auth-input" type="email" placeholder="you@example.com"
              value={email} onChange={e=>setEmail(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&handleSubmit()} />
          </div>

          <div className="auth-input-wrap">
            <label className="auth-input-label">Password</label>
            <input className="auth-input" type="password" placeholder="••••••••"
              value={password} onChange={e=>setPassword(e.target.value)}
              onKeyDown={e=>e.key==='Enter'&&handleSubmit()} />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button className="auth-submit" onClick={handleSubmit} disabled={loading}>
            {loading ? '...' : 'Enter the Simulation →'}
          </button>

          <div className="auth-divider" />

          <div style={{ textAlign:'center', fontSize:'0.84rem', color:'rgba(255,255,255,0.35)' }}>
            No account?{' '}
            <button className="auth-link" onClick={onRegister}>Create one</button>
          </div>
        </div>
      </LiquidGlass>
    </div>
  );
}
