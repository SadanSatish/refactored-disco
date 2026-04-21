import { useNavigate } from 'react-router-dom';

const FEATURES = [
  { icon:'🎯', title:'AI Study Planner',  desc:'Enter your goal and dates. AI builds a complete day-by-day roadmap instantly.' },
  { icon:'📹', title:'Embedded Videos',   desc:'Relevant YouTube lessons play inside the app — never leave the platform.' },
  { icon:'📝', title:'Smart Notes',       desc:'AI generates detailed structured notes for every topic automatically.' },
  { icon:'🧠', title:'Adaptive Quizzes',  desc:'MCQ, True/False, and scenario-based questions test real understanding.' },
  { icon:'💡', title:'Practice Problems', desc:'Step-by-step solutions with hints help you apply what you learned.' },
  { icon:'📊', title:'Progress Analytics',desc:'Heatmaps, streaks, weak areas, and quiz trends keep you on track.' },
];

const STEPS = [
  { n:1, title:'Create a goal',     desc:'Enter subject, skill level, date range, and daily hours.' },
  { n:2, title:'AI builds your plan', desc:'Full day-by-day roadmap generated in seconds.' },
  { n:3, title:'Study each day',    desc:'Video → Notes → Quiz → Practice — all in one page.' },
  { n:4, title:'Track and finish',  desc:'Dashboard updates automatically. Complete your goal.' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const btn = { padding:'12px 28px', borderRadius:'10px', fontSize:'15px', fontWeight:600, cursor:'pointer', border:'none', fontFamily:'inherit', transition:'all .15s' };

  return (
    <div style={{ minHeight:'100vh', background:'#fff', color:'#1a1a1a', fontFamily:'Inter,-apple-system,sans-serif' }}>
      {/* Nav */}
      <nav style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'18px 40px', borderBottom:'1px solid rgba(0,0,0,.07)', position:'sticky', top:0, background:'rgba(255,255,255,.92)', backdropFilter:'blur(10px)', zIndex:10 }}>
        <span style={{ fontFamily:'Syne,sans-serif', fontWeight:800, fontSize:'18px' }}>Smriti<span style={{ color:'#e85d04' }}>Yantra</span></span>
        <div style={{ display:'flex', gap:'10px' }}>
          <button onClick={() => navigate('/login')}  style={{ ...btn, background:'transparent', color:'#4a4a4a', border:'1px solid rgba(0,0,0,.15)' }}>Log in</button>
          <button onClick={() => navigate('/register')} style={{ ...btn, background:'#e85d04', color:'#fff', boxShadow:'0 2px 12px rgba(232,93,4,.3)' }}>Get started free</button>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign:'center', padding:'80px 24px 60px', maxWidth:'800px', margin:'0 auto' }}>
        <div style={{ display:'inline-flex', alignItems:'center', gap:'7px', background:'#fff4ec', border:'1px solid rgba(232,93,4,.2)', borderRadius:'99px', padding:'5px 14px', fontSize:'13px', fontWeight:500, color:'#e85d04', marginBottom:'24px' }}>
          <span>⚡</span> AI-powered learning — zero manual planning
        </div>
        <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'clamp(2.2rem,6vw,3.5rem)', fontWeight:800, lineHeight:1.1, letterSpacing:'-.03em', marginBottom:'20px' }}>
          From goal to mastery —<br /><span style={{ color:'#e85d04' }}>automatically</span>
        </h1>
        <p style={{ fontSize:'1.1rem', color:'#4a4a4a', lineHeight:1.7, marginBottom:'32px', maxWidth:'580px', margin:'0 auto 32px' }}>
          Tell SmritiYantra what you want to learn. AI generates your complete study plan, notes, quizzes, and practice problems — you just show up and learn.
        </p>
        <div style={{ display:'flex', gap:'12px', justifyContent:'center', flexWrap:'wrap' }}>
          <button onClick={() => navigate('/register')} style={{ ...btn, background:'#e85d04', color:'#fff', fontSize:'16px', padding:'14px 36px', boxShadow:'0 4px 20px rgba(232,93,4,.35)' }}>
            Start learning free →
          </button>
          <button onClick={() => navigate('/login')} style={{ ...btn, background:'#f5f4f0', color:'#1a1a1a', fontSize:'16px', padding:'14px 36px' }}>
            Sign in
          </button>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding:'60px 24px', background:'#f5f4f0' }}>
        <div style={{ maxWidth:'1080px', margin:'0 auto' }}>
          <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'clamp(1.6rem,4vw,2.2rem)', fontWeight:800, textAlign:'center', marginBottom:'40px', letterSpacing:'-.02em' }}>
            Everything you need to learn faster
          </h2>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:'16px' }}>
            {FEATURES.map((f,i) => (
              <div key={i} style={{ background:'#fff', borderRadius:'16px', padding:'24px', border:'1px solid rgba(0,0,0,.07)', transition:'transform .2s, box-shadow .2s' }}
                onMouseEnter={e => { e.currentTarget.style.transform='translateY(-3px)'; e.currentTarget.style.boxShadow='0 8px 32px rgba(0,0,0,.1)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow=''; }}>
                <div style={{ fontSize:'28px', marginBottom:'12px' }}>{f.icon}</div>
                <h3 style={{ fontFamily:'Syne,sans-serif', fontWeight:700, fontSize:'15px', marginBottom:'7px' }}>{f.title}</h3>
                <p style={{ fontSize:'13.5px', color:'#4a4a4a', lineHeight:1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ padding:'60px 24px', maxWidth:'800px', margin:'0 auto' }}>
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'clamp(1.6rem,4vw,2.2rem)', fontWeight:800, textAlign:'center', marginBottom:'40px', letterSpacing:'-.02em' }}>
          How it works
        </h2>
        <div style={{ display:'flex', flexDirection:'column', gap:'16px' }}>
          {STEPS.map(s => (
            <div key={s.n} style={{ display:'flex', gap:'20px', alignItems:'flex-start' }}>
              <div style={{ width:44, height:44, borderRadius:'50%', background:'#e85d04', color:'#fff', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'Syne,sans-serif', fontWeight:800, fontSize:'18px', flexShrink:0 }}>{s.n}</div>
              <div>
                <h3 style={{ fontFamily:'Syne,sans-serif', fontWeight:700, fontSize:'16px', marginBottom:'5px' }}>{s.title}</h3>
                <p style={{ color:'#4a4a4a', fontSize:'14px', lineHeight:1.6 }}>{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ background:'#1a1a1a', color:'#fff', padding:'60px 24px', textAlign:'center' }}>
        <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'clamp(1.6rem,4vw,2.2rem)', fontWeight:800, marginBottom:'16px' }}>
          Ready to master your next skill?
        </h2>
        <p style={{ color:'rgba(255,255,255,.65)', fontSize:'14px', marginBottom:'28px' }}>Join thousands of learners using AI to study smarter.</p>
        <button onClick={() => navigate('/register')} style={{ ...btn, background:'#e85d04', color:'#fff', fontSize:'16px', padding:'14px 40px' }}>
          Create your free plan →
        </button>
      </section>

      {/* Footer */}
      <footer style={{ background:'#111', color:'rgba(255,255,255,.5)', padding:'24px 40px', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:'12px', fontSize:'13px' }}>
        <span style={{ fontFamily:'Syne,sans-serif', fontWeight:700, color:'#fff' }}>Smriti<span style={{ color:'#e85d04' }}>Yantra</span></span>
        <span>AI-powered learning platform</span>
        <span>Built with NVIDIA NIM + YouTube API</span>
      </footer>
    </div>
  );
}
