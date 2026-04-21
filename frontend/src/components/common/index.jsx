import React from 'react';

/* ── Button ─────────────────────────────────────────────────────── */
export function Button({ children, onClick, type='button', variant='primary', size='md', loading=false, disabled=false, fullWidth=false, className='', style={} }) {
  const base = { display:'inline-flex', alignItems:'center', justifyContent:'center', gap:'7px', fontWeight:500, borderRadius:'10px', border:'none', cursor:disabled||loading?'not-allowed':'pointer', transition:'all .15s', whiteSpace:'nowrap', opacity:disabled||loading?.65:1, width:fullWidth?'100%':undefined, fontFamily:'inherit', ...style };
  const sizes = { sm:{padding:'6px 13px',fontSize:'13px'}, md:{padding:'9px 18px',fontSize:'14px'}, lg:{padding:'12px 26px',fontSize:'15px',fontWeight:600} };
  const variants = {
    primary:   {background:'#e85d04',color:'#fff',boxShadow:'0 1px 4px rgba(232,93,4,.25)'},
    secondary: {background:'#1e3a5f',color:'#fff'},
    outline:   {background:'transparent',color:'#1a1a1a',border:'1px solid rgba(0,0,0,.15)'},
    ghost:     {background:'transparent',color:'#4a4a4a'},
    danger:    {background:'#c1121f',color:'#fff'},
    success:   {background:'#2d6a4f',color:'#fff'},
  };
  const hoverMap = { primary:'#c94f00', secondary:'#162d4a', outline:'#f6f5f1', ghost:'#f6f5f1', danger:'#a31019', success:'#245740' };
  return (
    <button type={type} onClick={onClick} disabled={disabled||loading} className={className}
      style={{...base,...sizes[size],...variants[variant]}}
      onMouseEnter={e=>{ if(!disabled&&!loading) e.currentTarget.style.background=hoverMap[variant]; }}
      onMouseLeave={e=>{ if(!disabled&&!loading) e.currentTarget.style.background=variants[variant].background; }}
    >
      {loading && <Spinner size={13} color="currentColor" />}
      {children}
    </button>
  );
}

/* ── Spinner ─────────────────────────────────────────────────────── */
export function Spinner({ size=22, color='#e85d04' }) {
  return <span style={{ display:'inline-block', width:size, height:size, border:`2px solid ${color}25`, borderTop:`2px solid ${color}`, borderRadius:'50%', animation:'spin .65s linear infinite', flexShrink:0 }} />;
}

/* ── Skeleton ────────────────────────────────────────────────────── */
export function Skeleton({ width='100%', height=16, radius=6, style={} }) {
  return (
    <div style={{ width, height, borderRadius:radius, background:'linear-gradient(90deg,#ede9e0 25%,#f5f2ec 50%,#ede9e0 75%)', backgroundSize:'400px 100%', animation:'shimmer 1.4s ease infinite', ...style }} />
  );
}

/* ── Card ────────────────────────────────────────────────────────── */
export function Card({ children, style={}, onClick }) {
  return (
    <div onClick={onClick} style={{ background:'#fff', border:'1px solid rgba(0,0,0,.08)', borderRadius:'16px', padding:'22px', boxShadow:'0 1px 8px rgba(0,0,0,.05)', transition:onClick?'box-shadow .15s,transform .15s':undefined, cursor:onClick?'pointer':undefined, ...style }}
      onMouseEnter={onClick?e=>{e.currentTarget.style.boxShadow='0 4px 20px rgba(0,0,0,.1)';e.currentTarget.style.transform='translateY(-1px)'}:undefined}
      onMouseLeave={onClick?e=>{e.currentTarget.style.boxShadow='0 1px 8px rgba(0,0,0,.05)';e.currentTarget.style.transform='none'}:undefined}
    >{children}</div>
  );
}

/* ── Badge ───────────────────────────────────────────────────────── */
export function Badge({ children, variant='default' }) {
  const map = {
    default:     {bg:'#efede8',color:'#4a4a4a'},
    accent:      {bg:'#fff4ec',color:'#e85d04'},
    success:     {bg:'#eaf5ef',color:'#2d6a4f'},
    danger:      {bg:'#fdecea',color:'#c1121f'},
    info:        {bg:'#eef3f9',color:'#1e3a5f'},
    warning:     {bg:'#fffbeb',color:'#b45309'},
    pending:     {bg:'#efede8',color:'#888880'},
    in_progress: {bg:'#fff4ec',color:'#e85d04'},
    completed:   {bg:'#eaf5ef',color:'#2d6a4f'},
  };
  const v = map[variant] || map.default;
  return <span style={{ display:'inline-flex', alignItems:'center', gap:'4px', padding:'3px 9px', borderRadius:'99px', fontSize:'12px', fontWeight:500, background:v.bg, color:v.color }}>{children}</span>;
}

/* ── ProgressBar ─────────────────────────────────────────────────── */
export function ProgressBar({ value=0, max=100, color='#e85d04', height=6, animated=false }) {
  const pct = Math.min(100, Math.max(0, Math.round((value/max)*100)));
  return (
    <div style={{ background:'rgba(0,0,0,.07)', borderRadius:99, height, overflow:'hidden' }}>
      <div style={{ height:'100%', width:`${pct}%`, background:color, borderRadius:99, transition:'width .6s ease' }} />
    </div>
  );
}

/* ── EmptyState ──────────────────────────────────────────────────── */
export function EmptyState({ icon='📋', title, description, action }) {
  return (
    <div style={{ textAlign:'center', padding:'56px 24px' }}>
      <div style={{ fontSize:'44px', marginBottom:'14px', lineHeight:1 }}>{icon}</div>
      <h3 style={{ fontFamily:'Syne,sans-serif', fontSize:'18px', fontWeight:700, marginBottom:'7px' }}>{title}</h3>
      {description && <p style={{ color:'#888880', fontSize:'14px', maxWidth:'360px', margin:'0 auto', lineHeight:1.6, marginBottom:'20px' }}>{description}</p>}
      {action}
    </div>
  );
}

/* ── StepIndicator ───────────────────────────────────────────────── */
export function StepIndicator({ steps, current }) {
  const idx = steps.indexOf(current);
  return (
    <div style={{ display:'flex', alignItems:'center', gap:0, marginBottom:'28px', overflowX:'auto', paddingBottom:'4px' }}>
      {steps.map((step, i) => {
        const done = i < idx, active = step===current;
        return (
          <React.Fragment key={step}>
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:'5px', minWidth:'70px' }}>
              <div style={{ width:30, height:30, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'12px', fontWeight:700, background:done?'#2d6a4f':active?'#e85d04':'#efede8', color:done||active?'#fff':'#888880', border:active?'2px solid #e85d04':'2px solid transparent', transition:'all .2s' }}>
                {done ? '✓' : i+1}
              </div>
              <span style={{ fontSize:'11px', fontWeight:active?600:400, color:active?'#e85d04':done?'#2d6a4f':'#888880', textAlign:'center', lineHeight:1.3, textTransform:'capitalize', whiteSpace:'nowrap' }}>{step}</span>
            </div>
            {i<steps.length-1 && <div style={{ flex:1, height:2, background:done?'#2d6a4f':'#e5e3dc', margin:'-16px 4px 0', transition:'background .2s', minWidth:'16px' }} />}
          </React.Fragment>
        );
      })}
    </div>
  );
}

/* ── FormField ───────────────────────────────────────────────────── */
export function FormField({ label, error, hint, children, required }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'5px' }}>
      {label && <label style={{ fontSize:'13px', fontWeight:500, color:'#4a4a4a' }}>{label}{required && <span style={{ color:'#c1121f', marginLeft:'3px' }}>*</span>}</label>}
      {children}
      {hint  && !error && <span style={{ fontSize:'12px', color:'#888880' }}>{hint}</span>}
      {error && <span style={{ fontSize:'12px', color:'#c1121f', display:'flex', alignItems:'center', gap:'4px' }}>⚠ {error}</span>}
    </div>
  );
}

/* ── Input ───────────────────────────────────────────────────────── */
export function Input({ style={}, hasError=false, ...props }) {
  return (
    <input {...props} style={{ width:'100%', padding:'9px 13px', border:`1px solid ${hasError?'#c1121f':'rgba(0,0,0,.15)'}`, borderRadius:'10px', fontSize:'14px', color:'#1a1a1a', background:'#fff', outline:'none', transition:'border-color .15s,box-shadow .15s', ...style }}
      onFocus={e=>{ e.target.style.borderColor='#e85d04'; e.target.style.boxShadow='0 0 0 3px rgba(232,93,4,.1)'; }}
      onBlur={e=>{  e.target.style.borderColor=hasError?'#c1121f':'rgba(0,0,0,.15)'; e.target.style.boxShadow='none'; }}
    />
  );
}

/* ── Select ──────────────────────────────────────────────────────── */
export function Select({ children, style={}, ...props }) {
  return (
    <select {...props} style={{ width:'100%', padding:'9px 13px', border:'1px solid rgba(0,0,0,.15)', borderRadius:'10px', fontSize:'14px', color:'#1a1a1a', background:'#fff', outline:'none', cursor:'pointer', ...style }}>
      {children}
    </select>
  );
}

/* ── StatCard ────────────────────────────────────────────────────── */
export function StatCard({ label, value, sub, color='#1a1a1a', icon }) {
  return (
    <div style={{ background:'#fff', border:'1px solid rgba(0,0,0,.08)', borderRadius:'14px', padding:'18px 20px', boxShadow:'0 1px 6px rgba(0,0,0,.05)' }}>
      {icon && <div style={{ fontSize:'20px', marginBottom:'8px' }}>{icon}</div>}
      <div style={{ fontSize:'11px', color:'#888880', marginBottom:'5px', textTransform:'uppercase', letterSpacing:'.05em', fontWeight:500 }}>{label}</div>
      <div style={{ fontFamily:'Syne,sans-serif', fontSize:'26px', fontWeight:700, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontSize:'12px', color:'#888880', marginTop:'4px' }}>{sub}</div>}
    </div>
  );
}

/* ── PageHeader ──────────────────────────────────────────────────── */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', marginBottom:'28px', flexWrap:'wrap', gap:'12px' }}>
      <div>
        <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:'24px', fontWeight:800, marginBottom:'3px' }}>{title}</h1>
        {subtitle && <p style={{ color:'#888880', fontSize:'14px' }}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* ── ErrorMessage ────────────────────────────────────────────────── */
export function ErrorMessage({ message, onRetry }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', padding:'48px 24px', gap:'12px', textAlign:'center' }}>
      <div style={{ fontSize:'36px' }}>⚠️</div>
      <p style={{ color:'#c1121f', fontSize:'14px', maxWidth:'320px' }}>{message || 'Something went wrong'}</p>
      {onRetry && <Button onClick={onRetry} variant="outline" size="sm">Try again</Button>}
    </div>
  );
}

/* ── LoadingPage ─────────────────────────────────────────────────── */
export function LoadingPage({ message='Loading…' }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', minHeight:'60vh', gap:'14px' }}>
      <Spinner size={34} />
      <p style={{ color:'#888880', fontSize:'14px' }}>{message}</p>
    </div>
  );
}

/* ── SkeletonCard ────────────────────────────────────────────────── */
export function SkeletonCard() {
  return (
    <div style={{ background:'#fff', border:'1px solid rgba(0,0,0,.08)', borderRadius:'16px', padding:'22px', display:'flex', flexDirection:'column', gap:'10px' }}>
      <Skeleton width="40%" height={14} />
      <Skeleton width="70%" height={20} />
      <Skeleton width="55%" height={12} />
    </div>
  );
}

/* ── Divider ─────────────────────────────────────────────────────── */
export function Divider({ label }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'10px', margin:'6px 0' }}>
      <div style={{ flex:1, height:'1px', background:'rgba(0,0,0,.08)' }} />
      {label && <span style={{ fontSize:'12px', color:'#888880' }}>{label}</span>}
      <div style={{ flex:1, height:'1px', background:'rgba(0,0,0,.08)' }} />
    </div>
  );
}
