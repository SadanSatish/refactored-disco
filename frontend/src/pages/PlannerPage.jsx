import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { plannerApi } from '../api';
import { Button, Card, Badge, FormField, Input, Select, LoadingPage, ErrorMessage, EmptyState, ProgressBar } from '../components/common';

const LEVELS    = ['Beginner','Intermediate','Advanced'];
const LANGUAGES = ['English','Hindi','Tamil','Telugu','Bengali','Marathi','Spanish','French','German','Arabic'];
const SUBJECTS  = ['Python','JavaScript','React','Node.js','Data Science','Machine Learning','Java','C++','Web Development','SQL','DevOps','Cybersecurity','Flutter','iOS Development','Android Development','Other'];

function today() { return new Date().toISOString().split('T')[0]; }
function addDays(d, n) { const dt=new Date(d); dt.setDate(dt.getDate()+n); return dt.toISOString().split('T')[0]; }

export default function PlannerPage() {
  const navigate = useNavigate();
  const [activePlan, setActivePlan] = useState(null);
  const [allPlans,   setAllPlans]   = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error,      setError]      = useState(null);
  const [showForm,   setShowForm]   = useState(false);

  const [form, setForm] = useState({
    goal: '', subject: '', start_date: today(), end_date: addDays(today(), 13),
    hours_per_day: 2, level: 'Beginner', language: 'English',
  });

  const set = (f) => (e) => setForm(p => ({ ...p, [f]: e.target.value }));

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([plannerApi.getActive(), plannerApi.getAll()])
      .then(([ar, all]) => { setActivePlan(ar.plan); setAllPlans(all.plans||[]); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const totalDays = (() => {
    try {
      const d = Math.ceil((new Date(form.end_date)-new Date(form.start_date))/86400000)+1;
      return d > 0 ? d : 0;
    } catch { return 0; }
  })();

  const handleGenerate = async () => {
    if (!form.goal.trim()) { toast.error('Enter a learning goal'); return; }
    if (!form.subject.trim()) { toast.error('Enter a subject'); return; }
    if (totalDays < 1)  { toast.error('End date must be after start date'); return; }
    if (totalDays > 365) { toast.error('Plan cannot exceed 365 days'); return; }
    setGenerating(true);
    try {
      const res = await plannerApi.generate({
        ...form,
        hours_per_day: parseFloat(form.hours_per_day),
      });
      setActivePlan(res.plan);
      setShowForm(false);
      toast.success(`${totalDays}-day plan created!`);
      navigate('/dashboard');
    } catch (err) { toast.error(err.message); }
    finally { setGenerating(false); }
  };

  const handleRegenerate = async (planId) => {
    if (!confirm('Regenerate this plan? Your progress will be reset.')) return;
    setGenerating(true);
    try {
      const res = await plannerApi.regenerate(planId);
      setActivePlan(res.plan);
      toast.success('Plan regenerated!');
    } catch (err) { toast.error(err.message); }
    finally { setGenerating(false); }
  };

  if (loading) return <LoadingPage message="Loading your plans..." />;
  if (error)   return <ErrorMessage message={error} onRetry={load} />;

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'24px' }} className="fade-up">
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:'12px' }}>
        <div>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'24px', fontWeight:800, marginBottom:'4px' }}>Learning Plans</h1>
          <p style={{ color:'#888880', fontSize:'14px' }}>Generate an AI-powered study plan tailored to your goals</p>
        </div>
        {!showForm && <Button onClick={() => setShowForm(true)} size="lg">+ Create new plan</Button>}
      </div>

      {/* Generator form */}
      {showForm && (
        <Card style={{ border:'2px solid rgba(232,93,4,.2)', background:'linear-gradient(135deg,#fff,#fffcf9)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'22px' }}>
            <div style={{ width:38, height:38, borderRadius:'50%', background:'#fff4ec', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'18px' }}>🎯</div>
            <div>
              <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'17px', fontWeight:700 }}>AI Study Plan Generator</h2>
              <p style={{ color:'#888880', fontSize:'13px' }}>Tell us your goal — AI handles the rest</p>
            </div>
          </div>

          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'14px' }}>
            <FormField label="Learning goal" required hint="e.g. Get a Python developer job">
              <Input placeholder="What do you want to achieve?" value={form.goal} onChange={set('goal')} />
            </FormField>
            <FormField label="Subject / Course" required>
              <Select value={SUBJECTS.includes(form.subject)?form.subject:''} onChange={set('subject')}>
                <option value="">Pick a subject...</option>
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </Select>
              <Input placeholder="or type your own" value={form.subject} onChange={set('subject')} style={{ marginTop:'4px' }} />
            </FormField>
            <FormField label="Start date" required>
              <Input type="date" value={form.start_date} onChange={set('start_date')} min={today()} />
            </FormField>
            <FormField label="End date" required>
              <Input type="date" value={form.end_date} onChange={set('end_date')} min={form.start_date} />
            </FormField>
            <FormField label="Hours per day" hint="How many hours can you study daily?">
              <Select value={form.hours_per_day} onChange={set('hours_per_day')}>
                {[0.5,1,1.5,2,2.5,3,4,5,6].map(h => <option key={h} value={h}>{h}h/day</option>)}
              </Select>
            </FormField>
            <FormField label="Skill level">
              <Select value={form.level} onChange={set('level')}>
                {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
              </Select>
            </FormField>
            <FormField label="Preferred language">
              <Select value={form.language} onChange={set('language')}>
                {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </Select>
            </FormField>
            <FormField label="Plan summary">
              <div style={{ background:'#f5f4f0', borderRadius:'10px', padding:'10px 13px', fontSize:'13px', color:'#4a4a4a', lineHeight:1.7 }}>
                <div><strong>{totalDays}</strong> days  ·  <strong>{form.hours_per_day}h</strong>/day</div>
                <div><strong>{form.subject||'Subject'}</strong>  ·  {form.level}</div>
                <div style={{ color:'#888880', marginTop:'2px' }}>{totalDays > 0 ? `${form.start_date} → ${form.end_date}` : 'Set valid dates'}</div>
              </div>
            </FormField>
          </div>

          <div style={{ display:'flex', gap:'10px', marginTop:'20px', justifyContent:'flex-end' }}>
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleGenerate} loading={generating} size="lg" disabled={totalDays < 1}>
              {generating ? 'AI is creating your plan...' : `Generate ${totalDays}-day plan ✨`}
            </Button>
          </div>

          {generating && (
            <div style={{ marginTop:'16px', padding:'14px', background:'#f5f4f0', borderRadius:'10px', fontSize:'13px', color:'#4a4a4a', textAlign:'center' }}>
              <div style={{ marginBottom:'8px' }}>AI is building your personalized {totalDays}-day {form.subject} roadmap...</div>
              <div style={{ background:'#e85d04', height:'3px', borderRadius:'99px', animation:'shimmer 1.5s ease infinite', backgroundSize:'400px 100%', backgroundImage:'linear-gradient(90deg,#e85d04 25%,#f4a261 50%,#e85d04 75%)' }} />
            </div>
          )}
        </Card>
      )}

      {/* Active plan */}
      {activePlan && (
        <Card>
          <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'16px', flexWrap:'wrap', gap:'10px' }}>
            <div>
              <Badge variant="success">Active plan</Badge>
              <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'18px', fontWeight:700, marginTop:'8px', marginBottom:'3px' }}>{activePlan.goal}</h2>
              <div style={{ display:'flex', gap:'8px', flexWrap:'wrap', marginTop:'4px' }}>
                <Badge variant="info">{activePlan.subject}</Badge>
                <Badge variant="default">{activePlan.level}</Badge>
                <Badge variant="default">{activePlan.language}</Badge>
                <Badge variant="default">{activePlan.hours_per_day}h/day</Badge>
              </div>
            </div>
            <div style={{ display:'flex', gap:'8px' }}>
              <Button size="sm" variant="outline" onClick={() => handleRegenerate(activePlan.id)} loading={generating}>Regenerate</Button>
              <Button size="sm" onClick={() => navigate('/dashboard')}>Open dashboard →</Button>
            </div>
          </div>

          <div style={{ marginBottom:'12px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:'13px', color:'#888880', marginBottom:'6px' }}>
              <span>Progress</span>
              <span>{activePlan.completed_days}/{activePlan.total_days} days</span>
            </div>
            <ProgressBar value={activePlan.completed_days} max={activePlan.total_days||1} height={8} color="#2d6a4f" />
          </div>

          <div style={{ display:'flex', gap:'12px', fontSize:'13px', color:'#888880', flexWrap:'wrap' }}>
            <span>📅 {activePlan.start_date} → {activePlan.end_date}</span>
            <span>📚 {activePlan.total_days} days total</span>
          </div>

          {/* Day list preview */}
          {activePlan.days?.length > 0 && (
            <div style={{ marginTop:'16px', borderTop:'1px solid rgba(0,0,0,.07)', paddingTop:'14px' }}>
              <div style={{ fontSize:'13px', fontWeight:600, color:'#4a4a4a', marginBottom:'10px' }}>Study roadmap</div>
              <div style={{ display:'flex', flexDirection:'column', gap:'6px', maxHeight:'320px', overflowY:'auto' }}>
                {activePlan.days.map(day => (
                  <div key={day.id} onClick={() => !day.is_completed && navigate(`/study/${day.id}`)}
                    style={{ display:'flex', alignItems:'center', gap:'12px', padding:'10px 14px', borderRadius:'10px', border:'1px solid rgba(0,0,0,.07)', background:day.is_completed?'#f8faf9':'#fff', cursor:day.is_completed?'default':'pointer', transition:'all .15s' }}
                    onMouseEnter={e=>{ if(!day.is_completed) e.currentTarget.style.background='#fff9f6'; e.currentTarget.style.borderColor='rgba(232,93,4,.2)'; }}
                    onMouseLeave={e=>{ e.currentTarget.style.background=day.is_completed?'#f8faf9':'#fff'; e.currentTarget.style.borderColor='rgba(0,0,0,.07)'; }}>
                    <div style={{ width:30, height:30, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Syne,sans-serif', fontWeight:700, fontSize:'12px', flexShrink:0,
                      background:day.is_completed?'#eaf5ef':day.current_step!=='video'?'#fff4ec':'#f5f4f0',
                      color:day.is_completed?'#2d6a4f':day.current_step!=='video'?'#e85d04':'#888880' }}>
                      {day.is_completed ? '✓' : day.day_number}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:500, fontSize:'13.5px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{day.topic}</div>
                      <div style={{ fontSize:'11px', color:'#888880' }}>Day {day.day_number} · {day.date}</div>
                    </div>
                    <Badge variant={day.is_completed?'completed':day.current_step!=='video'?'in_progress':'pending'}>
                      {day.is_completed?'Done':day.current_step!=='video'?'Active':'Pending'}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {!activePlan && !showForm && (
        <Card>
          <EmptyState icon="🎯" title="No active plan yet"
            description="Create an AI-generated study plan to start your guided learning journey."
            action={<Button onClick={() => setShowForm(true)} size="lg">+ Create my first plan</Button>}
          />
        </Card>
      )}

      {/* Past plans */}
      {allPlans.filter(p => p.status==='archived').length > 0 && (
        <div>
          <div style={{ fontSize:'13px', fontWeight:600, color:'#888880', marginBottom:'10px', textTransform:'uppercase', letterSpacing:'.05em' }}>Past plans</div>
          <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
            {allPlans.filter(p=>p.status==='archived').map(plan => (
              <Card key={plan.id} style={{ padding:'14px 18px', display:'flex', alignItems:'center', gap:'14px', opacity:.7 }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:500, fontSize:'14px' }}>{plan.goal}</div>
                  <div style={{ fontSize:'12px', color:'#888880' }}>{plan.subject} · {plan.total_days} days · {plan.start_date}</div>
                </div>
                <Badge variant="default">Archived</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
