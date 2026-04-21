import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { adminApi } from '../api';
import toast from 'react-hot-toast';

export default function AdminPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  
  // Data states
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [notes, setNotes] = useState([]);
  const [quizAnalytics, setQuizAnalytics] = useState(null);
  const [reports, setReports] = useState(null);
  const [logs, setLogs] = useState([]);
  
  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [planSearch, setPlanSearch] = useState('');
  const [planStatus, setPlanStatus] = useState('');
  const [noteSearch, setNoteSearch] = useState('');
  const [logLevel, setLogLevel] = useState('');
  
  // Modals
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [userDetailsModal, setUserDetailsModal] = useState(false);
  const [planDetailsModal, setPlanDetailsModal] = useState(false);

  useEffect(() => {
    if (!user || !['admin','superadmin'].includes(user.role)) {
      navigate('/dashboard');
      return;
    }
    loadData();
  }, [user]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsData, usersData, plansData, notesData, quizData, reportsData, logsData] = await Promise.all([
        adminApi.getStats(),
        adminApi.getUsers({ limit: 100 }),
        adminApi.getPlans({ limit: 100 }),
        adminApi.getNotes({ limit: 100 }),
        adminApi.getQuizAnalytics(),
        adminApi.getReports(),
        adminApi.getLogs({ limit: 200 }),
      ]);
      setStats(statsData);
      setUsers(usersData.users || []);
      setPlans(plansData.plans || []);
      setNotes(notesData.notes || []);
      setQuizAnalytics(quizData);
      setReports(reportsData);
      setLogs(logsData.logs || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleUpdateUser = async (id, data) => {
    try {
      await adminApi.updateUser(id, data);
      setUsers(prev => prev.map(u => u.id === id ? { ...u, ...data } : u));
      toast.success('User updated successfully');
    } catch (err) {
      toast.error(err.message || 'Failed to update user');
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user permanently? All their data will be removed.')) return;
    try {
      await adminApi.deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      toast.success('User deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete user');
    }
  };

  const handleDeletePlan = async (id) => {
    if (!confirm('Delete this learning plan?')) return;
    try {
      await adminApi.deletePlan(id);
      setPlans(prev => prev.filter(p => p.id !== id));
      toast.success('Plan deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete plan');
    }
  };

  const handleRegeneratePlan = async (id) => {
    if (!confirm('Clear this plan? User will need to regenerate it.')) return;
    try {
      await adminApi.regeneratePlan(id);
      toast.success('Plan cleared');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to regenerate plan');
    }
  };

  const handleDeleteNote = async (id) => {
    if (!confirm('Delete this note?')) return;
    try {
      await adminApi.deleteNote(id);
      setNotes(prev => prev.filter(n => n.id !== id));
      toast.success('Note deleted');
    } catch (err) {
      toast.error(err.message || 'Failed to delete note');
    }
  };

  const handleClearLogs = async () => {
    if (!confirm('Clear logs older than 30 days?')) return;
    try {
      await adminApi.clearLogs();
      toast.success('Old logs cleared');
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to clear logs');
    }
  };

  const viewUserDetails = async (userId) => {
    try {
      const data = await adminApi.getUserDetails(userId);
      setSelectedUser(data);
      setUserDetailsModal(true);
    } catch (err) {
      toast.error(err.message || 'Failed to load user details');
    }
  };

  const viewPlanDetails = async (planId) => {
    try {
      const data = await adminApi.getPlanDetails(planId);
      setSelectedPlan(data);
      setPlanDetailsModal(true);
    } catch (err) {
      toast.error(err.message || 'Failed to load plan details');
    }
  };

  if (loading) {
    return (
      <div style={styles.loadingContainer}>
        <div style={styles.spinner}></div>
        <p style={styles.loadingText}>Loading admin panel...</p>
      </div>
    );
  }

  const filteredUsers = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
                       u.email.toLowerCase().includes(userSearch.toLowerCase());
    const matchRole = !userRole || u.role === userRole;
    const matchStatus = !userStatus || u.status === userStatus;
    return matchSearch && matchRole && matchStatus;
  });

  const filteredPlans = plans.filter(p => {
    const matchSearch = !planSearch || 
      p.subject?.toLowerCase().includes(planSearch.toLowerCase()) ||
      p.user_name?.toLowerCase().includes(planSearch.toLowerCase());
    const matchStatus = !planStatus || p.status === planStatus;
    return matchSearch && matchStatus;
  });

  const filteredNotes = notes.filter(n => 
    !noteSearch || 
    n.title?.toLowerCase().includes(noteSearch.toLowerCase()) ||
    n.topic?.toLowerCase().includes(noteSearch.toLowerCase())
  );

  const filteredLogs = logs.filter(l => !logLevel || l.level === logLevel);

  return (
    <div style={styles.container}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <div style={styles.sidebarHeader}>
          <h2 style={styles.sidebarTitle}>Admin Panel</h2>
          <p style={styles.sidebarSubtitle}>Platform Management</p>
        </div>
        <nav style={styles.nav}>
          {[
            { key: 'overview', icon: '📊', label: 'Overview' },
            { key: 'users', icon: '👥', label: 'Users' },
            { key: 'plans', icon: '📅', label: 'Plans' },
            { key: 'notes', icon: '📝', label: 'Notes' },
            { key: 'quiz', icon: '🎯', label: 'Quiz Analytics' },
            { key: 'reports', icon: '📈', label: 'Reports' },
            { key: 'logs', icon: '📋', label: 'System Logs' },
          ].map(item => (
            <button
              key={item.key}
              style={{
                ...styles.navItem,
                ...(tab === item.key ? styles.navItemActive : {}),
              }}
              onClick={() => setTab(item.key)}
            >
              <span style={styles.navIcon}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content */}
      <div style={styles.main}>
        {/* Overview Tab */}
        {tab === 'overview' && stats && (
          <div style={styles.content}>
            <h1 style={styles.pageTitle}>Dashboard Overview</h1>
            <div style={styles.statsGrid}>
              <StatCard title="Total Users" value={stats.users?.total || 0} subtitle={`${stats.users?.active || 0} active`} color="#4f46e5" />
              <StatCard title="Learning Plans" value={stats.plans?.total || 0} subtitle={`${stats.plans?.active || 0} active`} color="#059669" />
              <StatCard title="Notes Generated" value={stats.notes?.total || 0} subtitle="AI-powered" color="#7c3aed" />
              <StatCard title="Quiz Attempts" value={stats.quizAttempts?.total || 0} subtitle={`${stats.quizAttempts?.avgScore || 0}% avg score`} color="#dc2626" />
              <StatCard title="Daily Active" value={stats.dailyActive || 0} subtitle="Last 24 hours" color="#ea580c" />
              <StatCard title="Weekly Active" value={stats.weeklyActive || 0} subtitle="Last 7 days" color="#0891b2" />
            </div>
            
            <div style={styles.quickActions}>
              <h2 style={styles.sectionTitle}>Quick Actions</h2>
              <div style={styles.actionGrid}>
                <button style={styles.actionBtn} onClick={() => setTab('users')}>
                  <span style={styles.actionIcon}>👥</span>
                  <span>Manage Users</span>
                </button>
                <button style={styles.actionBtn} onClick={() => setTab('plans')}>
                  <span style={styles.actionIcon}>📅</span>
                  <span>View Plans</span>
                </button>
                <button style={styles.actionBtn} onClick={() => setTab('reports')}>
                  <span style={styles.actionIcon}>📈</span>
                  <span>View Reports</span>
                </button>
                <button style={styles.actionBtn} onClick={loadData}>
                  <span style={styles.actionIcon}>🔄</span>
                  <span>Refresh Data</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {tab === 'users' && (
          <div style={styles.content}>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>User Management</h1>
              <div style={styles.filters}>
                <input
                  type="text"
                  placeholder="Search users..."
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  style={styles.searchInput}
                />
                <select value={userRole} onChange={e => setUserRole(e.target.value)} style={styles.select}>
                  <option value="">All Roles</option>
                  <option value="student">Student</option>
                  <option value="admin">Admin</option>
                  <option value="superadmin">Super Admin</option>
                </select>
                <select value={userStatus} onChange={e => setUserStatus(e.target.value)} style={styles.select}>
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
            
            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Email</th>
                    <th style={styles.th}>Role</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Plans</th>
                    <th style={styles.th}>Streak</th>
                    <th style={styles.th}>Joined</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map(u => (
                    <tr key={u.id} style={styles.tr}>
                      <td style={styles.td}>{u.id}</td>
                      <td style={styles.td}>{u.name}</td>
                      <td style={styles.td}>{u.email}</td>
                      <td style={styles.td}>
                        <select 
                          value={u.role} 
                          onChange={e => handleUpdateUser(u.id, { role: e.target.value })}
                          style={styles.roleSelect}
                        >
                          <option value="student">Student</option>
                          <option value="admin">Admin</option>
                          <option value="superadmin">Super Admin</option>
                        </select>
                      </td>
                      <td style={styles.td}>
                        <select 
                          value={u.status} 
                          onChange={e => handleUpdateUser(u.id, { status: e.target.value })}
                          style={styles.statusSelect}
                        >
                          <option value="active">Active</option>
                          <option value="suspended">Suspended</option>
                        </select>
                      </td>
                      <td style={styles.td}>{u.plan_count || 0}</td>
                      <td style={styles.td}>{u.study_streak || 0}</td>
                      <td style={styles.td}>{new Date(u.created_at).toLocaleDateString()}</td>
                      <td style={styles.td}>
                        <div style={styles.actionBtns}>
                          <button style={styles.btnView} onClick={() => viewUserDetails(u.id)}>View</button>
                          <button style={styles.btnDelete} onClick={() => handleDeleteUser(u.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredUsers.length === 0 && (
                <div style={styles.emptyState}>No users found</div>
              )}
            </div>
          </div>
        )}

        {/* Plans Tab */}
        {tab === 'plans' && (
          <div style={styles.content}>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>Learning Plans</h1>
              <div style={styles.filters}>
                <input
                  type="text"
                  placeholder="Search plans..."
                  value={planSearch}
                  onChange={e => setPlanSearch(e.target.value)}
                  style={styles.searchInput}
                />
                <select value={planStatus} onChange={e => setPlanStatus(e.target.value)} style={styles.select}>
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>
            
            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>User</th>
                    <th style={styles.th}>Subject</th>
                    <th style={styles.th}>Goal</th>
                    <th style={styles.th}>Progress</th>
                    <th style={styles.th}>Status</th>
                    <th style={styles.th}>Created</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPlans.map(p => (
                    <tr key={p.id} style={styles.tr}>
                      <td style={styles.td}>{p.id}</td>
                      <td style={styles.td}>{p.user_name}</td>
                      <td style={styles.td}>{p.subject}</td>
                      <td style={styles.td} title={p.goal}>{p.goal?.substring(0, 40)}...</td>
                      <td style={styles.td}>{p.completed_days || 0} / {p.total_days || 0}</td>
                      <td style={styles.td}>
                        <span style={getBadgeStyle(p.status)}>{p.status}</span>
                      </td>
                      <td style={styles.td}>{new Date(p.created_at).toLocaleDateString()}</td>
                      <td style={styles.td}>
                        <div style={styles.actionBtns}>
                          <button style={styles.btnView} onClick={() => viewPlanDetails(p.id)}>View</button>
                          <button style={styles.btnWarning} onClick={() => handleRegeneratePlan(p.id)}>Reset</button>
                          <button style={styles.btnDelete} onClick={() => handleDeletePlan(p.id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredPlans.length === 0 && (
                <div style={styles.emptyState}>No plans found</div>
              )}
            </div>
          </div>
        )}

        {/* Notes Tab */}
        {tab === 'notes' && (
          <div style={styles.content}>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>Notes Library</h1>
              <input
                type="text"
                placeholder="Search notes..."
                value={noteSearch}
                onChange={e => setNoteSearch(e.target.value)}
                style={styles.searchInput}
              />
            </div>
            
            <div style={styles.tableContainer}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>User</th>
                    <th style={styles.th}>Title</th>
                    <th style={styles.th}>Topic</th>
                    <th style={styles.th}>Subject</th>
                    <th style={styles.th}>Created</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNotes.map(n => (
                    <tr key={n.id} style={styles.tr}>
                      <td style={styles.td}>{n.id}</td>
                      <td style={styles.td}>{n.user_name}</td>
                      <td style={styles.td}>{n.title}</td>
                      <td style={styles.td}>{n.topic}</td>
                      <td style={styles.td}>{n.subject}</td>
                      <td style={styles.td}>{new Date(n.created_at).toLocaleDateString()}</td>
                      <td style={styles.td}>
                        <button style={styles.btnDelete} onClick={() => handleDeleteNote(n.id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredNotes.length === 0 && (
                <div style={styles.emptyState}>No notes found</div>
              )}
            </div>
          </div>
        )}

        {/* Quiz Analytics Tab */}
        {tab === 'quiz' && quizAnalytics && (
          <div style={styles.content}>
            <h1 style={styles.pageTitle}>Quiz Analytics</h1>
            <div style={styles.statsGrid}>
              <StatCard title="Total Attempts" value={quizAnalytics.overall?.total || 0} color="#4f46e5" />
              <StatCard title="Average Score" value={`${quizAnalytics.overall?.avg_score || 0}%`} color="#059669" />
              <StatCard title="Total Questions" value={quizAnalytics.overall?.total_questions || 0} color="#7c3aed" />
              <StatCard title="Correct Answers" value={quizAnalytics.overall?.total_correct || 0} color="#dc2626" />
            </div>

            <div style={styles.section}>
              <h2 style={styles.sectionTitle}>Top Performers</h2>
              <div style={styles.tableContainer}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>Rank</th>
                      <th style={styles.th}>Name</th>
                      <th style={styles.th}>Email</th>
                      <th style={styles.th}>Attempts</th>
                      <th style={styles.th}>Avg Score</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(quizAnalytics.topUsers || []).map((u, idx) => (
                      <tr key={idx} style={styles.tr}>
                        <td style={styles.td}>{idx + 1}</td>
                        <td style={styles.td}>{u.name}</td>
                        <td style={styles.td}>{u.email}</td>
                        <td style={styles.td}>{u.attempts}</td>
                        <td style={styles.td}>{u.avg_score}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Reports Tab */}
        {tab === 'reports' && reports && (
          <div style={styles.content}>
            <h1 style={styles.pageTitle}>Platform Reports</h1>
            
            <div style={styles.section}>
              <h2 style={styles.sectionTitle}>User Retention</h2>
              <div style={styles.statsGrid}>
                <StatCard title="Last 7 Days" value={reports.retention?.week_7 || 0} subtitle="active users" color="#059669" />
                <StatCard title="Last 14 Days" value={reports.retention?.week_14 || 0} subtitle="active users" color="#0891b2" />
                <StatCard title="Last 30 Days" value={reports.retention?.week_30 || 0} subtitle="active users" color="#7c3aed" />
              </div>
            </div>

            <div style={styles.section}>
              <h2 style={styles.sectionTitle}>Top Completion Rates</h2>
              <div style={styles.tableContainer}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>User</th>
                      <th style={styles.th}>Email</th>
                      <th style={styles.th}>Total Days</th>
                      <th style={styles.th}>Completed</th>
                      <th style={styles.th}>Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(reports.completion || []).slice(0, 10).map((r, idx) => (
                      <tr key={idx} style={styles.tr}>
                        <td style={styles.td}>{r.name}</td>
                        <td style={styles.td}>{r.email}</td>
                        <td style={styles.td}>{r.total_days}</td>
                        <td style={styles.td}>{r.completed_days}</td>
                        <td style={styles.td}>
                          <span style={getProgressStyle(r.completion_rate)}>{r.completion_rate}%</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Logs Tab */}
        {tab === 'logs' && (
          <div style={styles.content}>
            <div style={styles.header}>
              <h1 style={styles.pageTitle}>System Logs</h1>
              <div style={styles.filters}>
                <select value={logLevel} onChange={e => setLogLevel(e.target.value)} style={styles.select}>
                  <option value="">All Levels</option>
                  <option value="info">Info</option>
                  <option value="warn">Warning</option>
                  <option value="error">Error</option>
                </select>
                <button style={styles.btnWarning} onClick={handleClearLogs}>Clear Old Logs</button>
              </div>
            </div>
            
            <div style={styles.logsContainer}>
              {filteredLogs.map((log, idx) => (
                <div key={idx} style={getLogStyle(log.level)}>
                  <div style={styles.logHeader}>
                    <span style={styles.logLevel}>{log.level.toUpperCase()}</span>
                    <span style={styles.logTime}>{new Date(log.created_at).toLocaleString()}</span>
                  </div>
                  <div style={styles.logMessage}>{log.message}</div>
                </div>
              ))}
              {filteredLogs.length === 0 && (
                <div style={styles.emptyState}>No logs found</div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {userDetailsModal && selectedUser && (
        <Modal onClose={() => setUserDetailsModal(false)}>
          <h2 style={styles.modalTitle}>User Details</h2>
          <div style={styles.modalContent}>
            <div style={styles.detailRow}>
              <strong>Name:</strong> {selectedUser.user?.name}
            </div>
            <div style={styles.detailRow}>
              <strong>Email:</strong> {selectedUser.user?.email}
            </div>
            <div style={styles.detailRow}>
              <strong>Role:</strong> {selectedUser.user?.role}
            </div>
            <div style={styles.detailRow}>
              <strong>Status:</strong> {selectedUser.user?.status}
            </div>
            <div style={styles.detailRow}>
              <strong>Study Streak:</strong> {selectedUser.user?.study_streak} days
            </div>
            <div style={styles.detailRow}>
              <strong>Total Plans:</strong> {selectedUser.plans?.length || 0}
            </div>
            <div style={styles.detailRow}>
              <strong>Total Notes:</strong> {selectedUser.notesCount || 0}
            </div>
            <div style={styles.detailRow}>
              <strong>Quiz Attempts:</strong> {selectedUser.quizStats?.total || 0}
            </div>
            <div style={styles.detailRow}>
              <strong>Avg Quiz Score:</strong> {selectedUser.quizStats?.avgScore || 0}%
            </div>
          </div>
        </Modal>
      )}

      {/* Plan Details Modal */}
      {planDetailsModal && selectedPlan && (
        <Modal onClose={() => setPlanDetailsModal(false)}>
          <h2 style={styles.modalTitle}>Plan Details</h2>
          <div style={styles.modalContent}>
            <div style={styles.detailRow}>
              <strong>Subject:</strong> {selectedPlan.plan?.subject}
            </div>
            <div style={styles.detailRow}>
              <strong>Goal:</strong> {selectedPlan.plan?.goal}
            </div>
            <div style={styles.detailRow}>
              <strong>Level:</strong> {selectedPlan.plan?.level}
            </div>
            <div style={styles.detailRow}>
              <strong>Total Days:</strong> {selectedPlan.plan?.total_days}
            </div>
            <div style={styles.detailRow}>
              <strong>Completed Days:</strong> {selectedPlan.days?.filter(d => d.is_completed).length || 0}
            </div>
            <div style={styles.detailRow}>
              <strong>Status:</strong> {selectedPlan.plan?.status}
            </div>
            <h3 style={styles.sectionTitle}>Day Breakdown</h3>
            <div style={styles.daysList}>
              {(selectedPlan.days || []).map(day => (
                <div key={day.id} style={styles.dayItem}>
                  <strong>Day {day.day_number}:</strong> {day.topic}
                  {day.is_completed && <span style={styles.completedBadge}>✓</span>}
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function StatCard({ title, value, subtitle, color }) {
  return (
    <div style={{ ...styles.statCard, borderLeft: `4px solid ${color}` }}>
      <div style={styles.statTitle}>{title}</div>
      <div style={{ ...styles.statValue, color }}>{value}</div>
      {subtitle && <div style={styles.statSubtitle}>{subtitle}</div>}
    </div>
  );
}

function Modal({ children, onClose }) {
  return (
    <div style={styles.modalOverlay} onClick={onClose}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>
        <button style={styles.modalClose} onClick={onClose}>×</button>
        {children}
      </div>
    </div>
  );
}

function getBadgeStyle(status) {
  const colors = {
    active: { bg: '#dcfce7', color: '#166534' },
    completed: { bg: '#dbeafe', color: '#1e40af' },
    archived: { bg: '#f3f4f6', color: '#374151' },
  };
  const c = colors[status] || colors.active;
  return {
    padding: '4px 12px',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 500,
    background: c.bg,
    color: c.color,
  };
}

function getProgressStyle(rate) {
  const color = rate >= 80 ? '#059669' : rate >= 50 ? '#ea580c' : '#dc2626';
  return { color, fontWeight: 600 };
}

function getLogStyle(level) {
  const colors = {
    info: { bg: '#eff6ff', border: '#3b82f6' },
    warn: { bg: '#fef3c7', border: '#f59e0b' },
    error: { bg: '#fee2e2', border: '#ef4444' },
  };
  const c = colors[level] || colors.info;
  return {
    ...styles.logItem,
    background: c.bg,
    borderLeft: `3px solid ${c.border}`,
  };
}

const styles = {
  container: {
    display: 'flex',
    minHeight: '100vh',
    background: '#f9fafb',
  },
  sidebar: {
    width: '260px',
    background: '#fff',
    borderRight: '1px solid #e5e7eb',
    padding: '24px 0',
    position: 'sticky',
    top: 0,
    height: '100vh',
    overflowY: 'auto',
  },
  sidebarHeader: {
    padding: '0 24px 24px',
    borderBottom: '1px solid #e5e7eb',
  },
  sidebarTitle: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#111827',
    margin: 0,
  },
  sidebarSubtitle: {
    fontSize: '13px',
    color: '#6b7280',
    margin: '4px 0 0',
  },
  nav: {
    padding: '16px 12px',
  },
  navItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    width: '100%',
    padding: '12px 16px',
    border: 'none',
    background: 'transparent',
    borderRadius: '8px',
    fontSize: '14px',
    fontWeight: 500,
    color: '#4b5563',
    cursor: 'pointer',
    transition: 'all 0.15s',
    marginBottom: '4px',
  },
  navItemActive: {
    background: '#eff6ff',
    color: '#2563eb',
    fontWeight: 600,
  },
  navIcon: {
    fontSize: '18px',
  },
  main: {
    flex: 1,
    overflowY: 'auto',
  },
  content: {
    padding: '32px',
    maxWidth: '1400px',
  },
  pageTitle: {
    fontSize: '28px',
    fontWeight: 700,
    color: '#111827',
    margin: '0 0 24px',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '24px',
    gap: '16px',
    flexWrap: 'wrap',
  },
  filters: {
    display: 'flex',
    gap: '12px',
    alignItems: 'center',
  },
  searchInput: {
    padding: '10px 16px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '14px',
    minWidth: '250px',
  },
  select: {
    padding: '10px 16px',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    fontSize: '14px',
    background: '#fff',
  },
  roleSelect: {
    padding: '6px 10px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '13px',
  },
  statusSelect: {
    padding: '6px 10px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '13px',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '20px',
    marginBottom: '32px',
  },
  statCard: {
    background: '#fff',
    padding: '20px',
    borderRadius: '12px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  statTitle: {
    fontSize: '13px',
    color: '#6b7280',
    fontWeight: 500,
    marginBottom: '8px',
  },
  statValue: {
    fontSize: '32px',
    fontWeight: 700,
    marginBottom: '4px',
  },
  statSubtitle: {
    fontSize: '12px',
    color: '#9ca3af',
  },
  quickActions: {
    marginTop: '32px',
  },
  sectionTitle: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#111827',
    marginBottom: '16px',
  },
  actionGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
  },
  actionBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500,
    transition: 'all 0.15s',
  },
  actionIcon: {
    fontSize: '24px',
  },
  section: {
    marginTop: '32px',
  },
  tableContainer: {
    background: '#fff',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    padding: '14px 16px',
    textAlign: 'left',
    fontSize: '13px',
    fontWeight: 600,
    color: '#374151',
    background: '#f9fafb',
    borderBottom: '1px solid #e5e7eb',
  },
  tr: {
    borderBottom: '1px solid #f3f4f6',
  },
  td: {
    padding: '14px 16px',
    fontSize: '14px',
    color: '#111827',
  },
  actionBtns: {
    display: 'flex',
    gap: '8px',
  },
  btnView: {
    padding: '6px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    background: '#fff',
    fontSize: '13px',
    cursor: 'pointer',
    fontWeight: 500,
    color: '#374151',
  },
  btnWarning: {
    padding: '6px 12px',
    border: 'none',
    borderRadius: '6px',
    background: '#fbbf24',
    fontSize: '13px',
    cursor: 'pointer',
    fontWeight: 500,
    color: '#78350f',
  },
  btnDelete: {
    padding: '6px 12px',
    border: 'none',
    borderRadius: '6px',
    background: '#fee2e2',
    fontSize: '13px',
    cursor: 'pointer',
    fontWeight: 500,
    color: '#dc2626',
  },
  emptyState: {
    padding: '60px 20px',
    textAlign: 'center',
    color: '#9ca3af',
    fontSize: '14px',
  },
  logsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  },
  logItem: {
    padding: '16px',
    borderRadius: '8px',
  },
  logHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  logLevel: {
    fontSize: '12px',
    fontWeight: 600,
  },
  logTime: {
    fontSize: '12px',
    color: '#6b7280',
  },
  logMessage: {
    fontSize: '14px',
    color: '#111827',
  },
  loadingContainer: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    gap: '16px',
  },
  spinner: {
    width: '40px',
    height: '40px',
    border: '3px solid #e5e7eb',
    borderTop: '3px solid #2563eb',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  loadingText: {
    fontSize: '14px',
    color: '#6b7280',
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: '#fff',
    borderRadius: '16px',
    padding: '32px',
    maxWidth: '600px',
    width: '90%',
    maxHeight: '80vh',
    overflowY: 'auto',
    position: 'relative',
  },
  modalClose: {
    position: 'absolute',
    top: '16px',
    right: '16px',
    background: 'none',
    border: 'none',
    fontSize: '28px',
    cursor: 'pointer',
    color: '#9ca3af',
  },
  modalTitle: {
    fontSize: '24px',
    fontWeight: 700,
    marginBottom: '20px',
    color: '#111827',
  },
  modalContent: {
    fontSize: '14px',
  },
  detailRow: {
    padding: '12px 0',
    borderBottom: '1px solid #f3f4f6',
  },
  daysList: {
    marginTop: '12px',
  },
  dayItem: {
    padding: '10px',
    background: '#f9fafb',
    borderRadius: '6px',
    marginBottom: '8px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  completedBadge: {
    color: '#059669',
    fontWeight: 600,
  },
};
