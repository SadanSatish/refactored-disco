import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { plannerApi, notesApi, quizApi, practiceApi, downloadApi } from '../api';
import { Button, Card, Badge, StepIndicator, Spinner, ProgressBar, LoadingPage, ErrorMessage } from '../components/common';

const STEPS = ['video','notes','quiz','practice'];
function safeArr(v) { if (Array.isArray(v)) return v; try { return JSON.parse(v||'[]'); } catch { return []; } }

export default function StudyDayPage() {
  const { dayId } = useParams();
  const navigate  = useNavigate();

  const [day,       setDay]       = useState(null);
  const [note,      setNote]      = useState(null);
  const [questions, setQuestions] = useState([]);
  const [practice,  setPractice]  = useState([]);
  const [result,    setResult]    = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [busy,      setBusy]      = useState('');
  const [answers,   setAnswers]   = useState({});
  const [activeTab, setActiveTab] = useState('video');
  const [videoList, setVideoList] = useState([]);
  const [activeVid, setActiveVid] = useState(null);

  const load = useCallback(() => {
    setLoading(true); setError(null);
    plannerApi.getDay(dayId)
      .then(res => {
        setDay(res.day);
        setNote(res.note);
        setQuestions(res.questions||[]);
        setPractice(res.practice||[]);
        if (res.day.video_id) setActiveVid({ videoId: res.day.video_id, title: res.day.video_title, url: res.day.video_url });
        // Set active tab based on current_step
        const step = res.day.current_step || 'video';
        setActiveTab(STEPS.includes(step) ? step : 'video');
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [dayId]);

  useEffect(load, [load]);

  // Build answers map when questions arrive
  useEffect(() => {
    if (!questions.length) return;
    setAnswers(prev => {
      const next = {};
      questions.forEach(q => { next[q.id] = prev[q.id] ?? null; });
      return next;
    });
  }, [questions]);

  const completeStep = async (step) => {
    setBusy(`step-${step}`);
    try {
      const res = await plannerApi.completeStep(dayId, step);
      setDay(prev => ({ ...prev, [`${step}_done`]: true, current_step: res.nextStep }));
      if (res.dayComplete) {
        toast.success('Day complete! Great work 🎉');
        setTimeout(() => navigate('/dashboard'), 1500);
      } else {
        const next = res.nextStep;
        if (STEPS.includes(next)) setActiveTab(next);
        toast.success(`${step} done!`);
      }
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  };

  const handleGenerateNotes = async () => {
    setBusy('notes');
    try {
      const res = await notesApi.generate(dayId);
      setNote(res.note);
      setDay(prev => ({ ...prev, notes_done: true, current_step: 'quiz' }));
      toast.success('Notes ready!');
      setActiveTab('quiz');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  };

  const handleGenerateQuiz = async () => {
    setBusy('quiz');
    try {
      const res = await quizApi.generate(dayId);
      setQuestions(res.questions||[]);
      toast.success('Quiz ready!');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  };

  const handleSubmitQuiz = async () => {
    const all = questions.every(q => answers[q.id] !== null && answers[q.id] !== undefined);
    if (!all) { toast.error('Answer all questions first'); return; }
    setBusy('submit');
    try {
      const ans = questions.map(q => answers[q.id]);
      const res = await quizApi.submit(dayId, ans);
      setResult(res);
      setDay(prev => ({ ...prev, quiz_done: true, current_step: 'practice' }));
      toast.success(`Score: ${res.score}%`);
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  };

  const handleGeneratePractice = async () => {
    setBusy('practice');
    try {
      const res = await practiceApi.generate(dayId);
      setPractice(res.questions||[]);
      toast.success('Practice problems ready!');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  };

  if (loading) return <LoadingPage message="Loading today lesson..." />;
  if (error)   return <ErrorMessage message={error} onRetry={load} />;
  if (!day)    return <ErrorMessage message="Day not found" />;

  const subtopics = safeArr(day.subtopics);
  const token = localStorage.getItem('sy_token');

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'22px' }} className="fade-up">
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:'12px' }}>
        <div>
          <button onClick={() => navigate('/dashboard')} style={{ color:'#888880', fontSize:'13px', marginBottom:'7px', background:'none', border:'none', cursor:'pointer', padding:0 }}>
            ← Dashboard
          </button>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'21px', fontWeight:800, marginBottom:'3px' }}>{day.topic}</h1>
          <div style={{ display:'flex', gap:'8px', flexWrap:'wrap' }}>
            <Badge variant="default">Day {day.day_number}</Badge>
            <Badge variant="default">{day.estimated_minutes} min</Badge>
            <Badge variant={day.is_completed ? 'completed' : 'in_progress'}>{day.is_completed ? 'Done' : 'In progress'}</Badge>
          </div>
        </div>
        {note && (
          <a href={`${downloadApi.dayNotes(dayId)}`}
            style={{ display:'inline-flex', alignItems:'center', gap:'6px', padding:'8px 14px', borderRadius:'10px', border:'1px solid rgba(0,0,0,.15)', background:'#fff', fontSize:'13px', color:'#4a4a4a', textDecoration:'none', transition:'background .15s' }}
            onMouseEnter={e=>e.currentTarget.style.background='#f5f4f0'}
            onMouseLeave={e=>e.currentTarget.style.background='#fff'}>
            ⬇ Download notes
          </a>
        )}
      </div>

      {/* Subtopics */}
      {subtopics.length > 0 && (
        <div style={{ display:'flex', gap:'7px', flexWrap:'wrap' }}>
          {subtopics.map((s,i) => <span key={i} style={{ padding:'4px 10px', borderRadius:'99px', background:'#f5f4f0', fontSize:'12px', color:'#4a4a4a' }}>{s}</span>)}
        </div>
      )}

      {/* Tab nav */}
      <div style={{ display:'flex', gap:'4px', background:'#f5f4f0', padding:'4px', borderRadius:'12px', flexWrap:'wrap' }}>
        {[
          { id:'video',    label:'📹 Video',    done: day.video_done    },
          { id:'notes',    label:'📝 Notes',    done: day.notes_done    },
          { id:'quiz',     label:'🧠 Quiz',     done: day.quiz_done     },
          { id:'practice', label:'💡 Practice', done: day.practice_done },
        ].map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{ flex:1, minWidth:'80px', padding:'8px 12px', borderRadius:'9px', border:'none', cursor:'pointer', fontFamily:'inherit', fontSize:'13px', fontWeight:activeTab===tab.id?600:400, transition:'all .15s',
              background:activeTab===tab.id?'#fff':'transparent',
              color:activeTab===tab.id?'#e85d04':'#4a4a4a',
              boxShadow:activeTab===tab.id?'0 1px 6px rgba(0,0,0,.08)':'none' }}>
            {tab.label} {tab.done && '✓'}
          </button>
        ))}
      </div>

      {/* VIDEO TAB */}
      {activeTab === 'video' && (
        <Card>
          <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'4px' }}>Watch the lesson</h2>
          <p style={{ color:'#888880', fontSize:'13px', marginBottom:'16px' }}>Watch the video then mark as done to unlock notes</p>

          {activeVid && !activeVid.isSearchFallback ? (
            <div style={{ position:'relative', paddingBottom:'56.25%', height:0, borderRadius:'12px', overflow:'hidden', marginBottom:'14px', background:'#000' }}>
              <iframe src={`https://www.youtube.com/embed/${activeVid.videoId}?rel=0&modestbranding=1`}
                title={activeVid.title||'Lesson'} allowFullScreen
                allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture"
                style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', border:'none' }} />
            </div>
          ) : (
            <div style={{ background:'#f5f4f0', borderRadius:'12px', padding:'40px 24px', textAlign:'center', marginBottom:'14px' }}>
              <p style={{ color:'#4a4a4a', fontSize:'14px', marginBottom:'12px' }}>
                {activeVid?.isSearchFallback ? 'YouTube API not configured — search manually:' : 'Loading video...'}
              </p>
              {activeVid?.isSearchFallback && (
                <a href={activeVid.url} target="_blank" rel="noreferrer">
                  <Button variant="secondary" size="sm">Search on YouTube ↗</Button>
                </a>
              )}
              {!activeVid && <Spinner size={28} />}
            </div>
          )}

          {activeVid && (
            <div style={{ marginBottom:'16px', padding:'8px 0', borderBottom:'1px solid rgba(0,0,0,.06)' }}>
              <div style={{ fontWeight:500, fontSize:'13.5px' }}>{activeVid.title}</div>
            </div>
          )}

          {!day.video_done ? (
            <Button onClick={() => completeStep('video')} loading={busy==='step-video'} size="lg">
              ✓ Mark as watched — unlock notes
            </Button>
          ) : (
            <div style={{ display:'flex', alignItems:'center', gap:'10px' }}>
              <Badge variant="success">✓ Video done</Badge>
              <Button onClick={() => setActiveTab('notes')} variant="outline" size="sm">Go to notes →</Button>
            </div>
          )}
        </Card>
      )}

      {/* NOTES TAB */}
      {activeTab === 'notes' && (
        day.video_done ? (
          note ? (
            <NoteView note={note} onContinue={() => { setActiveTab('quiz'); if (!questions.length) handleGenerateQuiz(); }} continueBusy={busy==='quiz'} />
          ) : (
            <Card>
              <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'4px' }}>Generate study notes</h2>
              <p style={{ color:'#888880', fontSize:'13px', marginBottom:'16px' }}>AI creates detailed notes from this lesson</p>
              {day.video_title && <div style={{ background:'#f5f4f0', borderRadius:'9px', padding:'9px 13px', marginBottom:'14px', fontSize:'13px' }}>Based on: <strong>{day.video_title}</strong></div>}
              <Button onClick={handleGenerateNotes} loading={busy==='notes'} size="lg">
                {busy==='notes' ? 'Generating with AI...' : '✨ Generate notes'}
              </Button>
            </Card>
          )
        ) : (
          <Card style={{ textAlign:'center', padding:'40px' }}>
            <p style={{ color:'#888880', marginBottom:'16px' }}>Watch the video first to unlock notes</p>
            <Button onClick={() => setActiveTab('video')} variant="outline">← Go to video</Button>
          </Card>
        )
      )}

      {/* QUIZ TAB */}
      {activeTab === 'quiz' && (
        day.notes_done ? (
          result ? (
            <ResultView result={result} onContinue={() => { setActiveTab('practice'); if (!practice.length) handleGeneratePractice(); }} continueBusy={busy==='practice'} />
          ) : questions.length > 0 ? (
            <QuizView questions={questions} answers={answers} setAnswers={setAnswers} onSubmit={handleSubmitQuiz} submitting={busy==='submit'} />
          ) : (
            <Card>
              <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'4px' }}>Take the quiz</h2>
              <p style={{ color:'#888880', fontSize:'13px', marginBottom:'16px' }}>Test your understanding with 7 questions</p>
              <Button onClick={handleGenerateQuiz} loading={busy==='quiz'} size="lg">
                {busy==='quiz' ? 'Generating questions...' : '✨ Generate quiz'}
              </Button>
            </Card>
          )
        ) : (
          <Card style={{ textAlign:'center', padding:'40px' }}>
            <p style={{ color:'#888880', marginBottom:'16px' }}>Generate notes first to unlock quiz</p>
            <Button onClick={() => setActiveTab('notes')} variant="outline">← Go to notes</Button>
          </Card>
        )
      )}

      {/* PRACTICE TAB */}
      {activeTab === 'practice' && (
        day.quiz_done ? (
          practice.length > 0 ? (
            <PracticeView problems={practice} onComplete={() => completeStep('practice')} completing={busy==='step-practice'} dayDone={day.practice_done} />
          ) : (
            <Card>
              <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'4px' }}>Practice problems</h2>
              <p style={{ color:'#888880', fontSize:'13px', marginBottom:'16px' }}>3 problems across easy, medium, and hard difficulty</p>
              <Button onClick={handleGeneratePractice} loading={busy==='practice'} size="lg">
                {busy==='practice' ? 'Generating problems...' : '✨ Generate practice problems'}
              </Button>
            </Card>
          )
        ) : (
          <Card style={{ textAlign:'center', padding:'40px' }}>
            <p style={{ color:'#888880', marginBottom:'16px' }}>Submit the quiz first to unlock practice</p>
            <Button onClick={() => setActiveTab('quiz')} variant="outline">← Go to quiz</Button>
          </Card>
        )
      )}
    </div>
  );
}

/* ── NoteView ─────────────────────────────── */
function NoteView({ note, onContinue, continueBusy }) {
  const concepts = safeArr(note.content);
  return (
    <Card>
      <div style={{ marginBottom:'16px' }}>
        <Badge variant="success">✓ Notes ready</Badge>
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'18px', fontWeight:700, margin:'8px 0 3px' }}>{note.title}</h2>
        {note.summary && <div style={{ background:'#f5f4f0', borderRadius:'9px', padding:'12px 14px', fontSize:'13.5px', color:'#4a4a4a', lineHeight:1.7, marginTop:'10px' }}>{note.summary}</div>}
      </div>
      {concepts.map((c,i) => (
        <div key={i} style={{ borderTop:'1px solid rgba(0,0,0,.07)', paddingTop:'16px', marginBottom:'16px' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'8px' }}>
            <div style={{ width:24, height:24, borderRadius:'50%', background:'#fff4ec', color:'#e85d04', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'11px', fontWeight:700, flexShrink:0 }}>{i+1}</div>
            <h3 style={{ fontFamily:'Syne,sans-serif', fontSize:'14px', fontWeight:700 }}>{c.name}</h3>
          </div>
          <p style={{ fontSize:'13.5px', color:'#2a2a2a', lineHeight:1.75, marginBottom:'8px', marginLeft:'32px' }}>{c.explanation}</p>
          {c.example && <div style={{ marginLeft:'32px', background:'#eef3f9', borderRadius:'7px', padding:'9px 13px', fontSize:'13px', color:'#1e3a5f', lineHeight:1.6, marginBottom:'7px' }}><strong>Example:</strong> {c.example}</div>}
          {c.keyTakeaway && <div style={{ marginLeft:'32px', background:'#fff4ec', borderRadius:'7px', padding:'9px 13px', fontSize:'13px', color:'#b04000', lineHeight:1.6 }}><strong>Key takeaway:</strong> {c.keyTakeaway}</div>}
        </div>
      ))}
      <div style={{ borderTop:'1px solid rgba(0,0,0,.07)', paddingTop:'16px', display:'flex', justifyContent:'flex-end' }}>
        <Button onClick={onContinue} loading={continueBusy} size="lg">{continueBusy ? 'Generating quiz...' : 'Continue to quiz →'}</Button>
      </div>
    </Card>
  );
}

/* ── QuizView ─────────────────────────────── */
function QuizView({ questions, answers, setAnswers, onSubmit, submitting }) {
  const answered = questions.filter(q => answers[q.id] !== null && answers[q.id] !== undefined).length;
  const allDone  = answered === questions.length;
  return (
    <Card>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'18px', flexWrap:'wrap', gap:'10px' }}>
        <div>
          <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'3px' }}>Quiz</h2>
          <p style={{ color:'#888880', fontSize:'13px' }}>{answered}/{questions.length} answered</p>
        </div>
        <div style={{ width:'130px' }}><ProgressBar value={answered} max={questions.length} height={5} /></div>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:'16px', marginBottom:'20px' }}>
        {questions.map((q, qi) => {
          const opts = safeArr(q.options);
          const isSelected = (oi) => answers[q.id] === oi;
          return (
            <div key={q.id} style={{ background:'#f8f7f3', borderRadius:'11px', padding:'14px', border:answers[q.id]!=null?'1px solid rgba(232,93,4,.18)':'1px solid transparent' }}>
              <div style={{ display:'flex', alignItems:'flex-start', gap:'8px', marginBottom:'11px' }}>
                <span style={{ fontFamily:'Syne,sans-serif', fontWeight:700, color:'#e85d04', flexShrink:0, fontSize:'13px' }}>Q{qi+1}</span>
                <span style={{ fontWeight:500, fontSize:'13.5px', lineHeight:1.55 }}>{q.question}</span>
              </div>
              {opts.length > 0 ? (
                <div style={{ display:'flex', flexDirection:'column', gap:'6px', marginLeft:'20px' }}>
                  {opts.map((opt, oi) => (
                    <button key={oi} onClick={() => setAnswers(a => ({...a,[q.id]:oi}))}
                      style={{ display:'flex', alignItems:'flex-start', gap:'8px', padding:'9px 12px', borderRadius:'8px', textAlign:'left', width:'100%', cursor:'pointer', border:`1.5px solid ${isSelected(oi)?'#e85d04':'rgba(0,0,0,.08)'}`, background:isSelected(oi)?'#fff4ec':'#fff', fontSize:'13.5px', color:isSelected(oi)?'#b04000':'#1a1a1a', fontFamily:'inherit', transition:'all .12s' }}>
                      <span style={{ width:20, height:20, borderRadius:'50%', flexShrink:0, marginTop:'1px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'10px', fontWeight:700, background:isSelected(oi)?'#e85d04':'#efede8', color:isSelected(oi)?'#fff':'#888' }}>{String.fromCharCode(65+oi)}</span>
                      <span style={{ lineHeight:1.5 }}>{opt}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <input style={{ width:'100%', marginLeft:'20px', maxWidth:'calc(100% - 20px)', padding:'8px 12px', borderRadius:'8px', border:'1px solid rgba(0,0,0,.15)', fontSize:'13.5px', fontFamily:'inherit' }}
                  placeholder="Your answer..." value={answers[q.id]||''}
                  onChange={e => setAnswers(a => ({...a,[q.id]:e.target.value}))} />
              )}
            </div>
          );
        })}
      </div>
      <div style={{ display:'flex', justifyContent:'flex-end', alignItems:'center', gap:'10px' }}>
        {!allDone && <span style={{ fontSize:'12px', color:'#888880' }}>Answer all {questions.length} questions</span>}
        <Button onClick={onSubmit} loading={submitting} disabled={!allDone} size="lg">Submit answers →</Button>
      </div>
    </Card>
  );
}

/* ── ResultView ───────────────────────────── */
function ResultView({ result, onContinue, continueBusy }) {
  const { score=0, correct=0, total=0, evaluated=[] } = result;
  const scoreColor = s => s>=70?'#2d6a4f':s>=50?'#e85d04':'#c1121f';
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
      <Card style={{ textAlign:'center', padding:'32px' }}>
        <div style={{ fontSize:'48px', marginBottom:'10px' }}>{score>=80?'🏆':score>=60?'👍':'📚'}</div>
        <div style={{ fontFamily:'Syne,sans-serif', fontSize:'36px', fontWeight:800, color:scoreColor(score), lineHeight:1, marginBottom:'6px' }}>{score}%</div>
        <p style={{ color:'#888880', fontSize:'14px', marginBottom:'16px' }}>{correct} of {total} correct</p>
        <div style={{ display:'flex', justifyContent:'center', marginBottom:'20px' }}>
          <div style={{ width:'180px' }}><ProgressBar value={score} color={scoreColor(score)} height={8} /></div>
        </div>
        <p style={{ fontSize:'13.5px', color:'#4a4a4a', maxWidth:'380px', margin:'0 auto 22px' }}>
          {score>=80?'Excellent! Outstanding understanding.':score>=60?'Good job! Review the answers below.':'Keep going — revisit the notes and try again.'}
        </p>
        <Button onClick={onContinue} loading={continueBusy} size="lg" variant={score>=70?'success':'primary'}>
          {continueBusy ? 'Loading practice...' : 'Continue to practice →'}
        </Button>
      </Card>
      {evaluated.length > 0 && (
        <Card>
          <h3 style={{ fontFamily:'Syne,sans-serif', fontSize:'15px', fontWeight:700, marginBottom:'14px' }}>Answer review</h3>
          <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
            {evaluated.map((item, i) => {
              const opts = safeArr(item.options);
              return (
                <div key={i} style={{ padding:'12px', borderRadius:'10px', background:item.is_correct?'#eaf5ef':'#fdecea', border:`1px solid ${item.is_correct?'rgba(45,106,79,.15)':'rgba(193,18,31,.12)'}` }}>
                  <div style={{ display:'flex', gap:'7px', alignItems:'flex-start', marginBottom:'7px' }}>
                    <span style={{ fontSize:'14px', flexShrink:0 }}>{item.is_correct?'✅':'❌'}</span>
                    <span style={{ fontWeight:500, fontSize:'13.5px', lineHeight:1.5 }}>Q{i+1}. {item.question}</span>
                  </div>
                  {!item.is_correct && opts.length > 0 && (
                    <div style={{ fontSize:'12.5px', marginLeft:'22px', marginBottom:'5px', lineHeight:1.7 }}>
                      <span style={{ color:'#c1121f' }}>Your answer: </span><span style={{ color:'#4a4a4a' }}>{opts[item.chosen_index]??item.chosen_index??'—'}</span><br/>
                      <span style={{ color:'#2d6a4f' }}>Correct: </span><span style={{ color:'#4a4a4a' }}>{opts[item.correct_index]??item.correct_index}</span>
                    </div>
                  )}
                  {item.explanation && <div style={{ fontSize:'12.5px', color:'#4a4a4a', marginLeft:'22px', lineHeight:1.6 }}>💡 {item.explanation}</div>}
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

/* ── PracticeView ─────────────────────────── */
function PracticeView({ problems, onComplete, completing, dayDone }) {
  const [revealed,    setRevealed]    = useState({});
  const [showHint,    setShowHint]    = useState({});
  const [userAnswers, setUserAnswers] = useState({});

  const diffColor = d => d==='easy'?'#2d6a4f':d==='hard'?'#c1121f':'#b45309';
  const diffBg    = d => d==='easy'?'#eaf5ef':d==='hard'?'#fdecea':'#fffbeb';

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
      <Card>
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'4px' }}>Practice problems</h2>
        <p style={{ color:'#888880', fontSize:'13px', marginBottom:'16px' }}>Apply what you learned. Try each problem, use hints if stuck.</p>
        <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
          {problems.map((p, i) => {
            const hints = safeArr(p.hints);
            const steps = safeArr(p.solution_steps);
            const hintIdx = showHint[p.id] || 0;
            return (
              <div key={p.id} style={{ border:'1px solid rgba(0,0,0,.08)', borderRadius:'12px', overflow:'hidden' }}>
                <div style={{ padding:'12px 14px', background:diffBg(p.difficulty), display:'flex', alignItems:'center', justifyContent:'space-between', gap:'10px' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                    <span style={{ fontFamily:'Syne,sans-serif', fontWeight:700, fontSize:'13px', color:'#4a4a4a' }}>Problem {i+1}</span>
                    <span style={{ padding:'2px 8px', borderRadius:'99px', fontSize:'11px', fontWeight:500, background:diffBg(p.difficulty), color:diffColor(p.difficulty), border:`1px solid ${diffColor(p.difficulty)}30` }}>{p.difficulty}</span>
                  </div>
                  <div style={{ display:'flex', gap:'6px' }}>
                    {hints.length > 0 && !revealed[p.id] && (
                      <button onClick={() => setShowHint(h => ({...h,[p.id]:Math.min((h[p.id]||0)+1, hints.length)}))}
                        style={{ padding:'4px 10px', borderRadius:'6px', fontSize:'12px', border:'1px solid rgba(0,0,0,.15)', background:'#fff', cursor:'pointer', fontFamily:'inherit', color:'#4a4a4a' }}>
                        💡 Hint {hintIdx > 0 ? `(${hintIdx}/${hints.length})` : ''}
                      </button>
                    )}
                    <button onClick={() => setRevealed(r => ({...r,[p.id]:!r[p.id]}))}
                      style={{ padding:'4px 10px', borderRadius:'6px', fontSize:'12px', border:'1px solid rgba(0,0,0,.15)', background:'#fff', cursor:'pointer', fontFamily:'inherit', color:'#e85d04' }}>
                      {revealed[p.id] ? 'Hide' : 'Show answer'}
                    </button>
                  </div>
                </div>
                <div style={{ padding:'14px' }}>
                  <p style={{ fontSize:'14px', fontWeight:500, lineHeight:1.6, marginBottom:'12px' }}>{p.question}</p>

                  {hintIdx > 0 && hints.slice(0, hintIdx).map((h, hi) => (
                    <div key={hi} style={{ background:'#fffbeb', border:'1px solid rgba(180,83,9,.15)', borderRadius:'7px', padding:'8px 12px', fontSize:'13px', color:'#92400e', marginBottom:'8px' }}>
                      💡 Hint {hi+1}: {h}
                    </div>
                  ))}

                  <textarea placeholder="Write your answer here..." value={userAnswers[p.id]||''}
                    onChange={e => setUserAnswers(a => ({...a,[p.id]:e.target.value}))}
                    rows={3} style={{ width:'100%', padding:'9px 12px', borderRadius:'8px', border:'1px solid rgba(0,0,0,.12)', fontSize:'13.5px', fontFamily:'inherit', resize:'vertical', marginBottom:'8px' }} />

                  {revealed[p.id] && (
                    <div style={{ background:'#eef3f9', border:'1px solid rgba(30,58,95,.12)', borderRadius:'9px', padding:'12px 14px', marginTop:'4px' }}>
                      <div style={{ fontSize:'13px', fontWeight:600, color:'#1e3a5f', marginBottom:'8px' }}>Solution</div>
                      <p style={{ fontSize:'13.5px', color:'#2a2a2a', lineHeight:1.7, marginBottom:'10px' }}>{p.solution}</p>
                      {steps.length > 0 && (
                        <div>
                          <div style={{ fontSize:'12px', fontWeight:600, color:'#1e3a5f', marginBottom:'6px' }}>Step-by-step:</div>
                          {steps.map((s,si) => (
                            <div key={si} style={{ display:'flex', gap:'8px', marginBottom:'5px', fontSize:'13px', color:'#4a4a4a' }}>
                              <span style={{ width:20, height:20, borderRadius:'50%', background:'#1e3a5f', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'10px', fontWeight:700, flexShrink:0, marginTop:'1px' }}>{si+1}</span>
                              {s}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {!dayDone && (
        <Card style={{ textAlign:'center', padding:'28px', background:'linear-gradient(135deg,#fff,#fffcf9)', border:'2px solid rgba(232,93,4,.15)' }}>
          <div style={{ fontSize:'32px', marginBottom:'10px' }}>🎯</div>
          <h3 style={{ fontFamily:'Syne,sans-serif', fontSize:'16px', fontWeight:700, marginBottom:'6px' }}>Ready to complete Day {problems[0]?.topic_tag ? '' : ''}?</h3>
          <p style={{ color:'#888880', fontSize:'13px', marginBottom:'16px' }}>Mark this day as complete to unlock the next one and update your progress.</p>
          <Button onClick={onComplete} loading={completing} size="lg" variant="success">
            Complete day &amp; continue →
          </Button>
        </Card>
      )}
      {dayDone && (
        <div style={{ textAlign:'center', padding:'20px', background:'#eaf5ef', borderRadius:'12px', color:'#2d6a4f', fontWeight:600 }}>
          ✅ Day complete! Great work.
        </div>
      )}
    </div>
  );
}
