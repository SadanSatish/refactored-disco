import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardApi } from '../api';
import { Card, Button, Badge, ProgressBar, StatCard, EmptyState, LoadingPage, ErrorMessage, SkeletonCard } from '../components/common';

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
      <div style={{ fontSize:'13px',fontWeight:600,marginBottom:'8px',color:'#4a4a4a' }}>Activity — last 90 days</div>
      <div style={{ display:'flex',flexWrap:'wrap',gap:'3px' }}>
        {days.map(({key,count}) => <div key={key} title={`${key}: ${count} sessions`} style={{ width:11,height:11,borderRadius:'2px',background:col(count) }} />)}
      </div>
    </div>
  );
}

function greeting() {
  const h=new Date().getHours(); return h<12?'morning':h<17?'afternoon':'evening';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate  = useNavigate();
  const [data,    setData]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    dashboardApi.get()
      .then(setData)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  if (loading) return (
    <div style={{ display:'flex',flexDirection:'column',gap:'20px' }}>
      <SkeletonCard /><div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:'12px' }}>
        {[1,2,3,4].map(i=><SkeletonCard key={i} />)}
      </div><SkeletonCard />
    </div>
  );
  if (error) return <ErrorMessage message={error} onRetry={load} />;

  if (data?.state === 'no_plan') {
    return (
      <div className="fade-up">
        <div style={{ marginBottom:'24px' }}>
          <h1 style={{ fontFamily:'Syne,sans-serif',fontSize:'24px',fontWeight:800,marginBottom:'4px' }}>Good {greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
          <p style={{ color:'#888880',fontSize:'14px' }}>Welcome to SmritiYantra. Create your first plan to begin.</p>
        </div>
        <Card style={{ border:'2px dashed rgba(232,93,4,.25)',background:'#fffcf9' }}>
          <EmptyState icon="🎯" title="No study plan yet"
            description="Generate an AI-powered study plan in seconds. Enter your goal, dates, and let AI build your personalized roadmap."
            action={<Button onClick={() => navigate('/planner')} size="lg">Generate my study plan ✨</Button>}
          />
        </Card>
      </div>
    );
  }

  const { plan, todayDay, progress, streak, heatmap, recentDays, totalDays } = data;
  const pct = progress?.completion_pct || 0;
  const completedDays = progress?.completed_days || 0;

  return (
    <div style={{ display:'flex',flexDirection:'column',gap:'22px' }} className="fade-up">
      <div>
        <h1 style={{ fontFamily:'Syne,sans-serif',fontSize:'24px',fontWeight:800,marginBottom:'4px' }}>Good {greeting()}, {user?.name?.split(' ')[0]} 👋</h1>
        <p style={{ color:'#888880',fontSize:'14px' }}>
          {todayDay ? `Today: ${todayDay.topic}` : data?.state==='no_plan'?'Create a plan to start':'Great work — keep the momentum going!'}
        </p>
      </div>

      {/* Stats */}
      <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(130px,1fr))',gap:'12px' }}>
        <StatCard icon="✅" label="Days done"    value={`${completedDays}/${totalDays||0}`} color="#2d6a4f" />
        <StatCard icon="📈" label="Progress"     value={`${pct}%`}                           color="#e85d04" />
        <StatCard icon="🔥" label="Streak"       value={streak?`${streak}d`:'—'}              color={streak>=3?'#e85d04':'#888880'} sub={streak>=3?'Keep going!':''} />
        <StatCard icon="🎯" label="Quiz avg"     value={progress?.quiz_avg?`${Math.round(progress.quiz_avg)}%`:'—'} color="#1e3a5f" />
      </div>

      {/* Progress bar */}
      <Card style={{ padding:'18px 22px' }}>
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'10px' }}>
          <div>
            <div style={{ fontWeight:600,fontSize:'14px' }}>{plan?.goal}</div>
            <div style={{ fontSize:'12px',color:'#888880',marginTop:'2px' }}>{plan?.subject} · {plan?.level}</div>
          </div>
          <span style={{ fontWeight:700,color:'#e85d04',fontSize:'16px' }}>{pct}%</span>
        </div>
        <ProgressBar value={pct} height={10} />
        <p style={{ fontSize:'12px',color:'#888880',marginTop:'6px' }}>{completedDays} of {totalDays} days completed</p>
      </Card>

      {/* Today card */}
      {todayDay && !todayDay.is_completed && (
        <Card style={{ border:'2px solid #fff4ec',background:'linear-gradient(135deg,#fff,#fffcf9)' }}>
          <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'14px' }}>
            <div>
              <Badge variant="in_progress">Today</Badge>
              <h3 style={{ fontFamily:'Syne,sans-serif',fontSize:'17px',fontWeight:700,margin:'8px 0 4px' }}>{todayDay.topic}</h3>
              <div style={{ display:'flex',gap:'8px',flexWrap:'wrap' }}>
                <span style={{ fontSize:'12px',color:'#888880' }}>Day {todayDay.day_number}</span>
                <span style={{ fontSize:'12px',color:'#888880' }}>·</span>
                <span style={{ fontSize:'12px',color:'#888880' }}>~{todayDay.estimated_minutes} min</span>
                {todayDay.current_step !== 'video' && (
                  <><span style={{ fontSize:'12px',color:'#888880' }}>·</span>
                  <span style={{ fontSize:'12px',color:'#e85d04',fontWeight:500 }}>Step: {todayDay.current_step}</span></>
                )}
              </div>
            </div>
            <Button onClick={() => navigate(`/study/${todayDay.id}`)} size="lg">
              {todayDay.current_step === 'video' ? 'Start learning →' : 'Continue →'}
            </Button>
          </div>
        </Card>
      )}

      {/* Heatmap */}
      <Card style={{ padding:'20px 22px' }}>
        <Heatmap data={heatmap} />
      </Card>

      {/* Recent days */}
      {recentDays?.length > 0 && (
        <div>
          <div style={{ fontSize:'13px',fontWeight:600,color:'#4a4a4a',marginBottom:'10px' }}>Recently completed</div>
          <div style={{ display:'flex',flexDirection:'column',gap:'6px' }}>
            {recentDays.map(day => (
              <Card key={day.id} style={{ padding:'12px 16px',display:'flex',alignItems:'center',gap:'12px' }}>
                <div style={{ width:30,height:30,borderRadius:'50%',background:'#eaf5ef',color:'#2d6a4f',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',fontWeight:700,flexShrink:0 }}>✓</div>
                <div style={{ flex:1,minWidth:0 }}>
                  <div style={{ fontWeight:500,fontSize:'13.5px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{day.topic}</div>
                  <div style={{ fontSize:'11px',color:'#888880' }}>Day {day.day_number} · {day.date}</div>
                </div>
                <Badge variant="completed">Done</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
