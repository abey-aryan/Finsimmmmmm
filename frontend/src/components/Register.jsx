import React, { useState, useRef } from 'react';
import LiquidGlass from 'liquid-glass-react';
import { apiCall } from '../App';

export default function Register({ onRegister, onLogin }) {
  const [form, setForm] = useState({ name:'', email:'', password:'', age:'', experience_level:'beginner' });
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const containerRef          = useRef(null);
  const update = k => e => setForm(f=>({...f,[k]:e.target.value}));

  const handleSubmit = async () => {
    if (!form.name||!form.email||!form.password||!form.age) { setError('All fields are required.'); return; }
    if (parseInt(form.age)<13) { setError('Must be at least 13 years old.'); return; }
    setLoading(true); setError('');
    try {
      const data = await apiCall('/auth/register',{method:'POST',body:JSON.stringify({...form,age:parseInt(form.age)})});
      onRegister(data.access_token,{id:data.user_id,name:data.name});
    } catch(e) { setError(e.detail||'Registration failed.'); }
    finally { setLoading(false); }
  };

  return (
    <div ref={containerRef} style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      padding:24, background:'var(--bg-0)', position:'relative', overflow:'hidden',
    }}>
      <div style={{ position:'fixed', top:'-20vh', right:'10%', width:'45vw', height:'45vw',
        background:'radial-gradient(circle,rgba(192,132,252,0.08) 0%,transparent 65%)',
        borderRadius:'50%', pointerEvents:'none', animation:'orb-float 14s ease-in-out infinite' }} />
      <div style={{ position:'fixed', bottom:'-10vh', left:'5%', width:'38vw', height:'38vw',
        background:'radial-gradient(circle,rgba(34,217,138,0.06) 0%,transparent 65%)',
        borderRadius:'50%', pointerEvents:'none', animation:'orb-float 18s ease-in-out infinite reverse' }} />

      <style>{`
        @keyframes orb-float{0%,100%{transform:translate(0,0) scale(1);}33%{transform:translate(3%,2%) scale(1.05);}66%{transform:translate(-2%,3%) scale(0.97);}}
        @keyframes card-in{from{opacity:0;transform:translateY(28px) scale(0.97);}to{opacity:1;transform:translateY(0) scale(1);}}
        .auth-input-label{display:block;font-family:'Geist Mono',monospace;font-size:0.62rem;color:rgba(255,255,255,0.35);letter-spacing:0.14em;text-transform:uppercase;margin-bottom:7px;}
        .auth-input{width:100%;background:rgba(255,255,255,0.06);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,0.10);border-radius:12px;padding:12px 16px;color:#eef2ff;font-family:'Geist Mono',monospace;font-size:0.88rem;transition:all 180ms;outline:none;}
        .auth-input:focus{border-color:rgba(94,179,255,0.50);background:rgba(255,255,255,0.09);box-shadow:0 0 0 3px rgba(94,179,255,0.10);}
        .auth-input::placeholder{color:rgba(255,255,255,0.20);}
        .auth-submit{width:100%;padding:14px;border-radius:14px;border:1px solid rgba(94,179,255,0.40);background:rgba(94,179,255,0.16);color:#7dc9ff;font-family:'Cabinet Grotesk',sans-serif;font-size:0.95rem;font-weight:700;cursor:pointer;transition:all 180ms;backdrop-filter:blur(10px);margin-top:6px;}
        .auth-submit:hover:not(:disabled){background:rgba(94,179,255,0.26);border-color:rgba(94,179,255,0.65);box-shadow:0 0 28px rgba(94,179,255,0.22);transform:translateY(-1px);}
        .auth-submit:disabled{opacity:0.4;cursor:not-allowed;}
        .auth-divider{height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,0.07),transparent);margin:20px 0;}
        .auth-link{background:none;border:none;color:rgba(94,179,255,0.90);cursor:pointer;font-size:0.88rem;font-family:'Cabinet Grotesk',sans-serif;font-weight:600;text-decoration:underline;text-underline-offset:3px;}
        .auth-error{background:rgba(255,77,109,0.09);border:1px solid rgba(255,77,109,0.28);border-radius:10px;padding:10px 14px;font-size:0.78rem;color:#ff7a94;font-family:'Geist Mono',monospace;margin-bottom:14px;}
      `}</style>

      <LiquidGlass mouseContainer={containerRef} displacementScale={55} blurAmount={0.08}
        saturation={150} aberrationIntensity={1.5} elasticity={0.25} cornerRadius={28} padding="0px"
        style={{width:'100%',maxWidth:440,animation:'card-in 500ms cubic-bezier(0.34,1.56,0.64,1) forwards'}}>
        <div style={{padding:'40px 38px'}}>
          <div style={{textAlign:'center',marginBottom:28}}>
            <div style={{fontFamily:"'Cabinet Grotesk',sans-serif",fontSize:'1.55rem',fontWeight:900,letterSpacing:'0.40em',textIndent:'0.40em',background:'linear-gradient(135deg,#e0f0ff 0%,#7dc9ff 40%,#c084fc 100%)',WebkitBackgroundClip:'text',WebkitTextFillColor:'transparent',backgroundClip:'text',marginBottom:6}}>BANDERSNATCH</div>
            <div style={{fontFamily:"'Geist Mono',monospace",fontSize:'0.63rem',color:'rgba(255,255,255,0.28)',letterSpacing:'0.18em'}}>// behavioral finance simulator</div>
          </div>

          <div style={{fontFamily:"'Cabinet Grotesk',sans-serif",fontSize:'1.25rem',fontWeight:800,color:'#eef2ff',marginBottom:3}}>Create account</div>
          <div style={{fontSize:'0.82rem',color:'rgba(255,255,255,0.38)',marginBottom:22}}>Begin your financial simulation journey</div>

          <div style={{marginBottom:16}}>
            <label className="auth-input-label">Full Name</label>
            <input className="auth-input" placeholder="Alex Morgan" value={form.name} onChange={update('name')} />
          </div>
          <div style={{marginBottom:16}}>
            <label className="auth-input-label">Email Address</label>
            <input className="auth-input" type="email" placeholder="you@example.com" value={form.email} onChange={update('email')} />
          </div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:14,marginBottom:16}}>
            <div>
              <label className="auth-input-label">Age</label>
              <input className="auth-input" type="number" placeholder="25" min="13" value={form.age} onChange={update('age')} />
            </div>
            <div>
              <label className="auth-input-label">Experience</label>
              <select className="auth-input" value={form.experience_level} onChange={update('experience_level')}
                style={{cursor:'pointer',appearance:'none'}}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div style={{marginBottom:16}}>
            <label className="auth-input-label">Password</label>
            <input className="auth-input" type="password" placeholder="Min. 8 characters" value={form.password} onChange={update('password')}
              onKeyDown={e=>e.key==='Enter'&&handleSubmit()} />
          </div>

          {error && <div className="auth-error">{error}</div>}

          <button className="auth-submit" onClick={handleSubmit} disabled={loading}>
            {loading ? '...' : 'Start Simulation →'}
          </button>

          <div className="auth-divider" />
          <div style={{textAlign:'center',fontSize:'0.84rem',color:'rgba(255,255,255,0.35)'}}>
            Have an account?{' '}
            <button className="auth-link" onClick={onLogin}>Sign in</button>
          </div>
        </div>
      </LiquidGlass>
    </div>
  );
}
