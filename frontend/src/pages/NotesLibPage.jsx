import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notesApi, downloadApi } from '../api';
import { Card, Badge, Button, EmptyState, LoadingPage, ErrorMessage } from '../components/common';

function safeArr(v) { if (Array.isArray(v)) return v; try { return JSON.parse(v||'[]'); } catch { return []; } }

export default function NotesLibPage() {
  const [notes,   setNotes]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [active,  setActive]  = useState(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    setLoading(true); setError(null);
    notesApi.getAll()
      .then(r => { const n=r.notes||[]; setNotes(n); if (n.length) setActive(n[0]); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  if (loading) return <LoadingPage message="Loading notes library..." />;
  if (error)   return <ErrorMessage message={error} onRetry={load} />;
  if (!notes.length) {
    return <Card><EmptyState icon="📝" title="No notes yet" description="Complete the notes step in a study day to generate AI-powered notes." action={<Button onClick={() => navigate('/dashboard')}>Go to dashboard →</Button>} /></Card>;
  }

  const concepts = active ? safeArr(active.content) : [];

  return (
    <div className="fade-up">
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'24px', flexWrap:'wrap', gap:'12px' }}>
        <div>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'24px', fontWeight:800, marginBottom:'4px' }}>Notes Library</h1>
          <p style={{ color:'#888880', fontSize:'14px' }}>{notes.length} note{notes.length!==1?'s':''} saved</p>
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:'20px', alignItems:'start' }}>
        <div style={{ display:'flex', flexDirection:'column', gap:'5px', position:'sticky', top:'20px' }}>
          {notes.map(n => (
            <button key={n.id} onClick={() => setActive(n)}
              style={{ textAlign:'left', padding:'10px 12px', borderRadius:'10px', border:'1px solid', cursor:'pointer', transition:'all .15s', background:active?.id===n.id?'#fff4ec':'#fff', borderColor:active?.id===n.id?'#e85d04':'rgba(0,0,0,.08)' }}>
              <div style={{ fontWeight:active?.id===n.id?600:400, fontSize:'13px', color:active?.id===n.id?'#b04000':'#1a1a1a', marginBottom:'2px', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{n.topic}</div>
              <div style={{ fontSize:'11px', color:'#888880' }}>Day {n.day_number} · {n.subject}</div>
            </button>
          ))}
        </div>

        {active && (
          <Card key={active.id}>
            <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'16px', flexWrap:'wrap', gap:'10px' }}>
              <div>
                <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'19px', fontWeight:700, marginBottom:'5px' }}>{active.title}</h2>
                <div style={{ display:'flex', gap:'7px', alignItems:'center', flexWrap:'wrap' }}>
                  <Badge variant="info">{active.subject}</Badge>
                  <span style={{ fontSize:'12px', color:'#888880' }}>Day {active.day_number}</span>
                  <span style={{ fontSize:'12px', color:'#888880' }}>{new Date(active.created_at).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</span>
                </div>
              </div>
              {active.plan_day_id && (
                <a href={downloadApi.dayNotes(active.plan_day_id)}
                  style={{ display:'flex', alignItems:'center', gap:'5px', padding:'7px 12px', borderRadius:'8px', border:'1px solid rgba(0,0,0,.12)', background:'#fff', fontSize:'13px', color:'#4a4a4a', textDecoration:'none', transition:'background .15s', whiteSpace:'nowrap' }}
                  onMouseEnter={e=>e.currentTarget.style.background='#f5f4f0'}
                  onMouseLeave={e=>e.currentTarget.style.background='#fff'}>
                  ⬇ Download
                </a>
              )}
            </div>

            {active.summary && (
              <div style={{ background:'#f8f7f3', borderRadius:'9px', padding:'12px 15px', marginBottom:'20px', fontSize:'13.5px', color:'#4a4a4a', lineHeight:1.7 }}>{active.summary}</div>
            )}

            {concepts.map((c, i) => (
              <div key={i} style={{ borderTop:'1px solid rgba(0,0,0,.07)', paddingTop:'16px', marginBottom:'16px' }}>
                <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'9px' }}>
                  <div style={{ width:24, height:24, borderRadius:'50%', background:'#fff4ec', color:'#e85d04', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'11px', fontWeight:700, flexShrink:0 }}>{i+1}</div>
                  <h3 style={{ fontFamily:'Syne,sans-serif', fontSize:'14px', fontWeight:700 }}>{c.name}</h3>
                </div>
                <p style={{ fontSize:'13.5px', color:'#2a2a2a', lineHeight:1.75, marginBottom:'8px', marginLeft:'32px' }}>{c.explanation}</p>
                {c.example && <div style={{ marginLeft:'32px', background:'#eef3f9', borderRadius:'7px', padding:'9px 12px', fontSize:'13px', color:'#1e3a5f', lineHeight:1.6, marginBottom:'7px' }}><strong>Example:</strong> {c.example}</div>}
                {c.keyTakeaway && <div style={{ marginLeft:'32px', background:'#fff4ec', borderRadius:'7px', padding:'9px 12px', fontSize:'13px', color:'#b04000', lineHeight:1.6 }}><strong>Key takeaway:</strong> {c.keyTakeaway}</div>}
              </div>
            ))}
          </Card>
        )}
      </div>
    </div>
  );
}
