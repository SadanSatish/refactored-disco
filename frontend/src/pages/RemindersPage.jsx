import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { remindersApi } from '../api';
import { Card, Button, Badge, EmptyState, LoadingPage, ErrorMessage, PageHeader, FormField, Input } from '../components/common';

function formatDt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-IN', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' });
}

export default function RemindersPage() {
  const [reminders, setReminders] = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [showForm,  setShowForm]  = useState(false);
  const [form,      setForm]      = useState({ title:'', message:'', remind_at:'' });
  const [saving,    setSaving]    = useState(false);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    remindersApi.getAll().then(r => setReminders(r.reminders || [])).catch(e => setError(e.message)).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const handleCreate = async () => {
    if (!form.title.trim() || !form.remind_at) { toast.error('Title and reminder time are required'); return; }
    setSaving(true);
    try {
      const res = await remindersApi.create(form);
      setReminders(prev => [res.reminder, ...prev]);
      setForm({ title:'', message:'', remind_at:'' });
      setShowForm(false);
      toast.success('Reminder set!');
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const handleDone = async (id) => {
    try {
      await remindersApi.markDone(id);
      setReminders(prev => prev.map(r => r.id === id ? { ...r, is_done: true } : r));
      toast.success('Marked as done');
    } catch (err) { toast.error(err.message); }
  };

  const handleDelete = async (id) => {
    try {
      await remindersApi.remove(id);
      setReminders(prev => prev.filter(r => r.id !== id));
      toast.success('Reminder deleted');
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <LoadingPage message="Loading reminders…" />;
  if (error)   return <ErrorMessage message={error} onRetry={load} />;

  const pending = reminders.filter(r => !r.is_done);
  const done    = reminders.filter(r => r.is_done);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'24px' }} className="fade-up">
      <PageHeader title="Reminders" subtitle={`${pending.length} pending reminder${pending.length !== 1 ? 's' : ''}`}
        action={<Button onClick={() => setShowForm(v => !v)}>{showForm ? 'Cancel' : '+ New reminder'}</Button>}
      />

      {showForm && (
        <Card>
          <h3 style={{ fontFamily:'Syne,sans-serif', fontSize:'15px', fontWeight:700, marginBottom:'18px' }}>Create reminder</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
            <FormField label="Title" required>
              <Input placeholder="e.g. Study React Hooks today" value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </FormField>
            <FormField label="Message (optional)">
              <Input placeholder="Any note…" value={form.message}
                onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
            </FormField>
            <FormField label="Remind at" required>
              <Input type="datetime-local" value={form.remind_at}
                onChange={e => setForm(f => ({ ...f, remind_at: e.target.value }))} />
            </FormField>
            <div style={{ display:'flex', gap:'10px' }}>
              <Button onClick={handleCreate} loading={saving}>Set reminder</Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}

      {reminders.length === 0 && (
        <Card>
          <EmptyState icon="🔔" title="No reminders yet"
            description="Set reminders to stay on track with your study schedule."
            action={<Button onClick={() => setShowForm(true)} size="lg">+ Create reminder</Button>}
          />
        </Card>
      )}

      {pending.length > 0 && (
        <section>
          <div style={{ fontSize:'13px', fontWeight:600, color:'#4a4a4a', marginBottom:'10px', textTransform:'uppercase', letterSpacing:'.05em' }}>Upcoming</div>
          <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
            {pending.map(r => <ReminderCard key={r.id} r={r} onDone={handleDone} onDelete={handleDelete} />)}
          </div>
        </section>
      )}

      {done.length > 0 && (
        <section>
          <div style={{ fontSize:'13px', fontWeight:600, color:'#888880', marginBottom:'10px', textTransform:'uppercase', letterSpacing:'.05em' }}>Completed</div>
          <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
            {done.map(r => <ReminderCard key={r.id} r={r} onDelete={handleDelete} />)}
          </div>
        </section>
      )}
    </div>
  );
}

function ReminderCard({ r, onDone, onDelete }) {
  const isPast = new Date(r.remind_at) < new Date();
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'14px', padding:'14px 18px', background:'#fff', border:`1px solid ${r.is_done ? 'rgba(0,0,0,.06)' : isPast && !r.is_done ? 'rgba(193,18,31,.15)' : 'rgba(0,0,0,.08)'}`, borderRadius:'12px', opacity: r.is_done ? .7 : 1 }}>
      <span style={{ fontSize:'20px', flexShrink:0 }}>{r.is_done ? '✅' : isPast ? '⏰' : '🔔'}</span>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontWeight:500, fontSize:'14px', marginBottom:'2px', textDecoration: r.is_done ? 'line-through' : 'none', color: r.is_done ? '#888880' : '#1a1a1a' }}>{r.title}</div>
        {r.message && <div style={{ fontSize:'12px', color:'#888880', marginBottom:'2px' }}>{r.message}</div>}
        <div style={{ fontSize:'12px', color: isPast && !r.is_done ? '#c1121f' : '#888880' }}>{formatDt(r.remind_at)}</div>
      </div>
      {!r.is_done && onDone && (
        <Button size="sm" variant="success" onClick={() => onDone(r.id)}>Done</Button>
      )}
      <button onClick={() => onDelete(r.id)} style={{ color:'#c1121f', padding:'4px 8px', borderRadius:'6px', fontSize:'12px', background:'none', border:'none', cursor:'pointer', flexShrink:0 }}
        onMouseEnter={e => e.currentTarget.style.background='#fdecea'}
        onMouseLeave={e => e.currentTarget.style.background='none'}
      >Delete</button>
    </div>
  );
}
