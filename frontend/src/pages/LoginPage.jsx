import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, FormField, Input, Card } from '../components/common';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form,   setForm]   = useState({ email:'', password:'' });
  const [errors, setErrors] = useState({});
  const [busy,   setBusy]   = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email) e.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (!form.password) e.password = 'Password is required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setErrors({ general: err.message });
    } finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#f6f5f1 0%,#fff4ec 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:'24px' }}>
      <div style={{ width:'100%', maxWidth:'400px' }} className="fade-up">
        <div style={{ textAlign:'center', marginBottom:'28px' }}>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'26px', fontWeight:800 }}>Smriti<span style={{ color:'#e85d04' }}>Yantra</span></h1>
          <p style={{ color:'#888880', fontSize:'14px', marginTop:'5px' }}>Your guided learning engine</p>
        </div>
        <Card>
          <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'19px', fontWeight:700, marginBottom:'4px' }}>Welcome back</h2>
          <p style={{ color:'#888880', fontSize:'13.5px', marginBottom:'22px' }}>Sign in to continue your journey</p>

          {errors.general && (
            <div style={{ background:'#fdecea', border:'1px solid rgba(193,18,31,.15)', borderRadius:'9px', padding:'11px 14px', marginBottom:'16px', fontSize:'13.5px', color:'#c1121f', display:'flex', alignItems:'center', gap:'6px' }}>
              ⚠ {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            <FormField label="Email address" error={errors.email}>
              <Input type="email" placeholder="you@example.com" value={form.email} hasError={!!errors.email}
                onChange={e => setForm(f => ({...f, email: e.target.value}))} autoComplete="email" />
            </FormField>
            <FormField label="Password" error={errors.password}>
              <Input type="password" placeholder="••••••••" value={form.password} hasError={!!errors.password}
                onChange={e => setForm(f => ({...f, password: e.target.value}))} autoComplete="current-password" />
            </FormField>
            <Button type="submit" loading={busy} size="lg" fullWidth style={{ marginTop:'4px' }}>
              Sign in
            </Button>
          </form>

          <p style={{ textAlign:'center', marginTop:'18px', fontSize:'13.5px', color:'#888880' }}>
            No account?{' '}
            <Link to="/register" style={{ color:'#e85d04', fontWeight:500 }}>Create one free</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
