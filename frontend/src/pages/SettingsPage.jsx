import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api';
import toast from 'react-hot-toast';
import { Card, Button, FormField, Input, Select } from '../components/common';

const LANGUAGES = ['English','Hindi','Tamil','Telugu','Bengali','Marathi','Spanish','French','German','Arabic','Japanese'];

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name||'', language: user?.language||'English', goals: user?.goals||'' });
  const [pwForm, setPwForm] = useState({ current:'', newPass:'', confirm:'' });
  const [saving, setSaving] = useState(false);
  const set = f => e => setForm(p => ({...p,[f]:e.target.value}));
  const setP = f => e => setPwForm(p => ({...p,[f]:e.target.value}));

  const saveProfile = async () => {
    setSaving(true);
    try {
      const res = await authApi.updateProfile(form);
      updateUser(res.user);
      toast.success('Profile updated!');
    } catch(e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'24px' }} className="fade-up">
      <div>
        <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'24px', fontWeight:800, marginBottom:'4px' }}>Settings</h1>
        <p style={{ color:'#888880', fontSize:'14px' }}>Manage your account preferences</p>
      </div>

      <Card>
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'18px' }}>Profile</h2>
        <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
          <FormField label="Full name">
            <Input value={form.name} onChange={set('name')} />
          </FormField>
          <FormField label="Preferred language">
            <Select value={form.language} onChange={set('language')}>
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </Select>
          </FormField>
          <FormField label="Learning goals" hint="Help AI personalize your notes and quizzes">
            <Input value={form.goals} onChange={set('goals')} placeholder="e.g. Get a data science job" />
          </FormField>
          <div>
            <Button onClick={saveProfile} loading={saving}>Save profile</Button>
          </div>
        </div>
      </Card>

      <Card style={{ border:'1px solid rgba(193,18,31,.1)' }}>
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'6px' }}>Account info</h2>
        <p style={{ color:'#888880', fontSize:'13px', marginBottom:'14px' }}>Read-only account details</p>
        <div style={{ display:'flex', flexDirection:'column', gap:'8px', fontSize:'13.5px' }}>
          <div style={{ display:'flex', gap:'8px' }}><span style={{ color:'#888880', minWidth:'60px' }}>Email</span><strong>{user?.email}</strong></div>
          <div style={{ display:'flex', gap:'8px' }}><span style={{ color:'#888880', minWidth:'60px' }}>Role</span><strong style={{ textTransform:'capitalize' }}>{user?.role||'student'}</strong></div>
          <div style={{ display:'flex', gap:'8px' }}><span style={{ color:'#888880', minWidth:'60px' }}>Streak</span><strong>🔥 {user?.study_streak||0} days</strong></div>
        </div>
      </Card>
    </div>
  );
}
