import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function NavItem({ to, icon, label, collapsed }) {
  return (
    <NavLink to={to} title={collapsed ? label : undefined}
      style={({ isActive }) => ({
        display:'flex', alignItems:'center', gap:'9px', padding:'9px 10px',
        borderRadius:'10px', fontSize:'13.5px', fontWeight:isActive?600:400,
        color:isActive?'#e85d04':'#4a4a4a', background:isActive?'#fff4ec':'transparent',
        textDecoration:'none', transition:'all .15s',
        justifyContent:collapsed?'center':'flex-start', whiteSpace:'nowrap', overflow:'hidden',
      })}
      onMouseEnter={e=>{ if (!e.currentTarget.style.background.includes('#fff4ec')) e.currentTarget.style.background='#f5f4f0'; }}
      onMouseLeave={e=>{ if (!e.currentTarget.style.background.includes('#fff4ec')) e.currentTarget.style.background='transparent'; }}
    >
      <span style={{ fontSize:'15px', flexShrink:0 }}>{icon}</span>
      {!collapsed && label}
    </NavLink>
  );
}

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const isAdmin = ['admin','superadmin'].includes(user?.role);
  const w = collapsed ? '62px' : '216px';

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'#f5f4f0' }}>
      <aside style={{ width:w, flexShrink:0, background:'#fff', borderRight:'1px solid rgba(0,0,0,.07)', display:'flex', flexDirection:'column', transition:'width .2s', overflow:'hidden', position:'sticky', top:0, height:'100vh', zIndex:20 }}>
        {/* Logo */}
        <div style={{ padding:'16px 12px', display:'flex', alignItems:'center', justifyContent:collapsed?'center':'space-between', borderBottom:'1px solid rgba(0,0,0,.06)', flexShrink:0 }}>
          {!collapsed && (
            <span style={{ fontFamily:'Syne,sans-serif', fontWeight:800, fontSize:'15px', whiteSpace:'nowrap', cursor:'pointer' }} onClick={() => navigate('/dashboard')}>
              Smriti<span style={{ color:'#e85d04' }}>Yantra</span>
            </span>
          )}
          <button onClick={() => setCollapsed(c=>!c)}
            style={{ width:24, height:24, borderRadius:'6px', display:'flex', alignItems:'center', justifyContent:'center', color:'#888', fontSize:'10px', background:'none', border:'none', cursor:'pointer', flexShrink:0 }}
            onMouseEnter={e=>e.currentTarget.style.background='#f5f4f0'}
            onMouseLeave={e=>e.currentTarget.style.background='none'}>
            {collapsed ? '▶' : '◀'}
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'8px', display:'flex', flexDirection:'column', gap:'2px', overflowY:'auto' }}>
          <NavItem to="/dashboard" icon="⊞" label="Dashboard"  collapsed={collapsed} />
          <NavItem to="/planner"   icon="🎯" label="My Plan"   collapsed={collapsed} />
          <NavItem to="/notes"     icon="📝" label="Notes"     collapsed={collapsed} />
          <NavItem to="/progress"  icon="📊" label="Progress"  collapsed={collapsed} />
          <NavItem to="/reminders" icon="🔔" label="Reminders" collapsed={collapsed} />
          <NavItem to="/settings"  icon="⚙️" label="Settings"  collapsed={collapsed} />
          {isAdmin && (
            <>
              {!collapsed && <div style={{ height:'1px', background:'rgba(0,0,0,.06)', margin:'6px 4px' }} />}
              <NavItem to="/admin" icon="🛡️" label="Admin" collapsed={collapsed} />
            </>
          )}
        </nav>

        {/* User + Logout */}
        <div style={{ padding:'8px', borderTop:'1px solid rgba(0,0,0,.06)', flexShrink:0 }}>
          {!collapsed && user && (
            <div style={{ padding:'8px 10px', borderRadius:'10px', background:'#f5f4f0', marginBottom:'4px' }}>
              <div style={{ fontSize:'13px', fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user.name}</div>
              <div style={{ fontSize:'11px', color:'#888880', textTransform:'capitalize' }}>{user.role||'student'}</div>
              {(user.study_streak||0) > 0 && (
                <div style={{ fontSize:'11px', color:'#e85d04', marginTop:'1px' }}>🔥 {user.study_streak}-day streak</div>
              )}
            </div>
          )}
          <button onClick={() => { logout(); navigate('/'); }}
            style={{ display:'flex', alignItems:'center', justifyContent:collapsed?'center':'flex-start', gap:'8px', padding:'8px 10px', borderRadius:'10px', fontSize:'13px', color:'#c1121f', background:'none', border:'none', cursor:'pointer', transition:'background .15s', fontWeight:500, width:'100%', fontFamily:'inherit' }}
            onMouseEnter={e=>e.currentTarget.style.background='#fdecea'}
            onMouseLeave={e=>e.currentTarget.style.background='none'}
            title={collapsed?'Sign out':undefined}>
            <span style={{ flexShrink:0 }}>↩</span>
            {!collapsed && 'Sign out'}
          </button>
        </div>
      </aside>

      <main style={{ flex:1, minWidth:0 }}>
        <div style={{ padding:'28px 32px', maxWidth:'1080px', width:'100%', margin:'0 auto' }}>
          {children}
        </div>
      </main>
    </div>
  );
}
