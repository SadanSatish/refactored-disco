import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#f6f5f1', padding:'24px' }}>
        <div style={{ maxWidth:'440px', textAlign:'center' }}>
          <div style={{ fontSize:'52px', marginBottom:'16px' }}>😵</div>
          <h2 style={{ fontFamily:'Syne,sans-serif', fontSize:'22px', fontWeight:700, marginBottom:'8px' }}>Something went wrong</h2>
          <p style={{ color:'#888880', fontSize:'14px', marginBottom:'24px', lineHeight:1.6 }}>
            An unexpected error occurred. Please refresh the page or go back to the dashboard.
          </p>
          {import.meta.env.DEV && this.state.error && (
            <pre style={{ background:'#fdecea', border:'1px solid rgba(193,18,31,.15)', borderRadius:'8px', padding:'12px', fontSize:'11px', textAlign:'left', marginBottom:'20px', overflow:'auto', color:'#c1121f', maxHeight:'160px' }}>
              {this.state.error.message}
            </pre>
          )}
          <div style={{ display:'flex', gap:'10px', justifyContent:'center' }}>
            <button onClick={() => window.location.reload()} style={{ padding:'9px 18px', borderRadius:'10px', background:'#e85d04', color:'#fff', border:'none', cursor:'pointer', fontWeight:500, fontSize:'14px', fontFamily:'inherit' }}>
              Refresh page
            </button>
            <button onClick={() => { window.location.href='/dashboard'; }} style={{ padding:'9px 18px', borderRadius:'10px', background:'transparent', color:'#4a4a4a', border:'1px solid rgba(0,0,0,.15)', cursor:'pointer', fontSize:'14px', fontFamily:'inherit' }}>
              Go to dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }
}
