import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button, FormField, Input, Select, Card } from '../components/common';

const LANGUAGES = ['English','Hindi','Tamil','Telugu','Kannada','Bengali','Marathi','Spanish','French','German','Arabic','Japanese'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form,   setForm]   = useState({ name:'', email:'', password:'', language:'English', goals:'' });
  const [errors, setErrors] = useState({});
  const [busy,   setBusy]   = useState(false);

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.name.trim())  e.name     = 'Name is required';
    if (!form.email)        e.email    = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 8) e.password = 'Minimum 8 characters';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      await register(form); // pass full form object
      navigate('/timetable');
    } catch (err) {
      setErrors({ general: err.message });
    } finally { setBusy(false); }
  };

  const strength = !form.password.length ? 0
    : form.password.length < 6 ? 1
    : form.password.length < 10 ? 2
    : /[A-Z]/.test(form.password) && /[0-9]/.test(form.password) ? 4 : 3;
  const sColors = ['','#c1121f','#b45309','#2d6a4f','#2d6a4f'];
  const sLabels = ['','Weak','Fair','Good','Strong'];

  return (
    <div style={{ minHeight:'100vh', background:'linear-gradient(135deg,#f6f5f1 0%,#fff4ec 100%)', display:'flex', alignItems:'center', justifyContent:'center', padding:'24px' }}>
      <div style={{ width:'100%', maxWidth:'420px' }} className="fade-up">
        <div style={{ textAlign:'center', marginBottom:'28px' }}>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'26px', fontWeight:800 }}>
            Smriti<span style={{ color:'#e85d04' }}>Yantra</span>
          </h1>
          <p style={{ color:'#888880', fontSize:'14px', marginTop:'5px' }}>Your guided learning engine</p>
        </div>

        <Card>
          <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'19px', fontWeight:700, marginBottom:'4px' }}>Create account</h2>
          <p style={{ color:'#888880', fontSize:'13.5px', marginBottom:'22px' }}>Start your structured learning journey today</p>

          {errors.general && (
            <div style={{ background:'#fdecea', border:'1px solid rgba(193,18,31,.15)', borderRadius:'9px', padding:'11px 14px', marginBottom:'16px', fontSize:'13.5px', color:'#c1121f' }}>
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            <FormField label="Full name" error={errors.name} required>
              <Input placeholder="Arjun Sharma" value={form.name} hasError={!!errors.name}
                onChange={set('name')} autoComplete="name" />
            </FormField>

            <FormField label="Email address" error={errors.email} required>
              <Input type="email" placeholder="you@example.com" value={form.email} hasError={!!errors.email}
                onChange={set('email')} autoComplete="email" />
            </FormField>

            <FormField label="Password" error={errors.password} hint="Minimum 8 characters" required>
              <Input type="password" placeholder="At least 8 characters" value={form.password}
                hasError={!!errors.password} onChange={set('password')} autoComplete="new-password" />
              {form.password.length > 0 && (
                <div style={{ marginTop:'5px' }}>
                  <div style={{ height:3, borderRadius:99, background:'#efede8', overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${(strength/4)*100}%`, background:sColors[strength], transition:'all .3s', borderRadius:99 }} />
                  </div>
                  <span style={{ fontSize:'11px', color:sColors[strength], fontWeight:500, display:'block', marginTop:'3px' }}>
                    {sLabels[strength]}
                  </span>
                </div>
              )}
            </FormField>

            <FormField label="Preferred learning language">
              <Select value={form.language} onChange={set('language')}>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </Select>
            </FormField>

            <FormField label="Learning goals (optional)" hint="e.g. Job interview prep, exam revision, personal curiosity">
              <Input placeholder="What are you learning for?" value={form.goals} onChange={set('goals')} />
            </FormField>

            <Button type="submit" loading={busy} size="lg" fullWidth style={{ marginTop:'4px' }}>
              Create account
            </Button>
          </form>

          <p style={{ textAlign:'center', marginTop:'18px', fontSize:'13.5px', color:'#888880' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color:'#e85d04', fontWeight:500 }}>Sign in</Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
