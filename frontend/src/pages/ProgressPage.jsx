import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { dashboardApi, downloadApi } from '../api';
import { Card, StatCard, Badge, ProgressBar, Button, LoadingPage, ErrorMessage, EmptyState } from '../components/common';

function Heatmap({ data }) {
  const map = {};
  (data||[]).forEach(r => { map[r.day] = parseInt(r.count,10); });
  const days = [];
  for (let i=89;i>=0;i--) {
    const d=new Date(); d.setDate(d.getDate()-i);
    days.push({ key:d.toISOString().split('T')[0], count:map[d.toISOString().split('T')[0]]||0 });
  }
  const col = c => !c?'#efede8':c===1?'#b7e4c7':c===2?'#52b788':'#2d6a4f';
  return (
    <div>
      <div style={{ fontSize:'13px', fontWeight:600, marginBottom:'8px', color:'#4a4a4a' }}>Study activity — last 90 days</div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:'3px' }}>
        {days.map(({key,count}) => <div key={key} title={`${key}: ${count} sessions`} style={{ width:11, height:11, borderRadius:'2px', background:col(count) }} />)}
      </div>
      <div style={{ display:'flex', alignItems:'center', gap:'5px', marginTop:'7px' }}>
        <span style={{ fontSize:'11px', color:'#888880' }}>Less</span>
        {['#efede8','#b7e4c7','#52b788','#2d6a4f'].map(c => <div key={c} style={{ width:11, height:11, borderRadius:'2px', background:c }} />)}
        <span style={{ fontSize:'11px', color:'#888880' }}>More</span>
      </div>
    </div>
  );
}

export default function ProgressPage() {
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    setLoading(true); setError(null);
    dashboardApi.progress()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  if (loading) return <LoadingPage message="Loading progress..." />;
  if (error)   return <ErrorMessage message={error} onRetry={load} />;

  if (!data?.plan) {
    return <Card><EmptyState icon="📊" title="No progress yet" description="Create a study plan and complete some days to see your analytics." action={<Button onClick={() => navigate('/planner')}>Create plan →</Button>} /></Card>;
  }

  const { progress={}, avgScore=0, weakTopics=[], strongTopics=[], heatmap=[], plan } = data;
  const pct = plan ? Math.round(((progress.completed_days||0) / (plan.total_days||1)) * 100) : 0;
  const scoreColor = s => s>=70?'#2d6a4f':s>=50?'#e85d04':'#c1121f';

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'24px' }} className="fade-up">
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:'12px' }}>
        <div>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'24px', fontWeight:800, marginBottom:'4px' }}>Progress</h1>
          <p style={{ color:'#888880', fontSize:'14px' }}>Your complete learning analytics</p>
        </div>
        {plan && (
          <a href={downloadApi.planNotes(plan.id)} style={{ display:'inline-flex', alignItems:'center', gap:'6px', padding:'8px 14px', borderRadius:'10px', border:'1px solid rgba(0,0,0,.15)', background:'#fff', fontSize:'13px', color:'#4a4a4a', textDecoration:'none', transition:'background .15s' }}
            onMouseEnter={e=>e.currentTarget.style.background='#f5f4f0'}
            onMouseLeave={e=>e.currentTarget.style.background='#fff'}>
            ⬇ Download all notes
          </a>
        )}
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))', gap:'12px' }}>
        <StatCard icon="✅" label="Days done"  value={`${progress.completed_days||0}/${plan?.total_days||0}`} color="#2d6a4f" />
        <StatCard icon="📈" label="Completion" value={`${pct}%`} color="#e85d04" />
        <StatCard icon="🎯" label="Quiz avg"   value={avgScore ? `${avgScore}%` : '—'} color={scoreColor(avgScore)} />
        <StatCard icon="🔥" label="Streak"     value={progress.streak ? `${progress.streak}d` : '—'} color={progress.streak>=3?'#e85d04':'#888880'} />
      </div>

      {/* Plan info */}
      <Card style={{ padding:'18px 22px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
          <div>
            <div style={{ fontWeight:600, fontSize:'14px' }}>{plan.goal}</div>
            <div style={{ fontSize:'12px', color:'#888880', marginTop:'2px' }}>{plan.subject} · {plan.level} · {plan.hours_per_day}h/day</div>
          </div>
          <span style={{ fontWeight:700, color:'#e85d04', fontSize:'16px' }}>{pct}%</span>
        </div>
        <ProgressBar value={pct} height={10} />
        <p style={{ fontSize:'12px', color:'#888880', marginTop:'6px' }}>{progress.completed_days||0} of {plan.total_days} days · {plan.start_date} → {plan.end_date}</p>
      </Card>

      {/* Recommendations */}
      {(weakTopics.length > 0 || strongTopics.length > 0) && (
        <Card style={{ border:'1px solid rgba(30,58,95,.12)', background:'#f8fbff' }}>
          <div style={{ fontSize:'13px', fontWeight:600, color:'#1e3a5f', marginBottom:'12px', display:'flex', alignItems:'center', gap:'6px' }}>💡 Insights</div>
          {strongTopics.length > 0 && (
            <div style={{ display:'flex', gap:'8px', alignItems:'flex-start', marginBottom:'10px' }}>
              <span>✅</span>
              <div style={{ fontSize:'13.5px', color:'#2a2a2a' }}>Strong areas: <strong>{strongTopics.slice(0,3).join(', ')}</strong></div>
            </div>
          )}
          {weakTopics.length > 0 && (
            <div style={{ display:'flex', gap:'8px', alignItems:'flex-start', marginBottom:'10px' }}>
              <span>⚠️</span>
              <div style={{ fontSize:'13.5px', color:'#2a2a2a' }}>Needs work: <strong>{weakTopics.slice(0,3).join(', ')}</strong> — review these topics</div>
            </div>
          )}
          {(progress.streak||0) >= 5 && (
            <div style={{ display:'flex', gap:'8px', alignItems:'flex-start' }}>
              <span>🔥</span>
              <div style={{ fontSize:'13.5px', color:'#2a2a2a' }}>{progress.streak}-day streak — excellent consistency!</div>
            </div>
          )}
        </Card>
      )}

      {/* Heatmap */}
      <Card style={{ padding:'20px 22px' }}>
        <Heatmap data={heatmap} />
      </Card>

      {/* Quiz score chart (if we have avgScore) */}
      {avgScore > 0 && (
        <Card>
          <div style={{ fontSize:'14px', fontWeight:600, marginBottom:'14px' }}>Performance summary</div>
          <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
            <div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'13px', marginBottom:'5px' }}>
                <span>Average quiz score</span><span style={{ fontWeight:700, color:scoreColor(avgScore) }}>{avgScore}%</span>
              </div>
              <ProgressBar value={avgScore} color={scoreColor(avgScore)} height={8} />
            </div>
            <div>
              <div style={{ display:'flex', justifyContent:'space-between', fontSize:'13px', marginBottom:'5px' }}>
                <span>Plan completion</span><span style={{ fontWeight:700, color:'#e85d04' }}>{pct}%</span>
              </div>
              <ProgressBar value={pct} height={8} />
            </div>
          </div>
        </Card>
      )}

      {/* Weak areas */}
      {weakTopics.length > 0 && (
        <Card style={{ border:'1px solid rgba(193,18,31,.12)', background:'#fffafa' }}>
          <div style={{ display:'flex', gap:'10px' }}>
            <span style={{ fontSize:'20px' }}>⚠️</span>
            <div>
              <div style={{ fontSize:'13.5px', fontWeight:600, color:'#c1121f', marginBottom:'4px' }}>Topics to revisit</div>
              <p style={{ fontSize:'13px', color:'#4a4a4a', lineHeight:1.6 }}>You are scoring below 60% in: <strong>{weakTopics.join(', ')}</strong>. Go back to those notes and retry the quiz.</p>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
