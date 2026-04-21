import api from './client';

export const authApi = {
  register:      (d)  => api.post('/auth/register', d),
  login:         (d)  => api.post('/auth/login', d),
  me:            ()   => api.get('/auth/me'),
  updateProfile: (d)  => api.patch('/auth/profile', d),
};

export const plannerApi = {
  generate:     (d)   => api.post('/planner/generate', d),
  getActive:    ()    => api.get('/planner/active'),
  getAll:       ()    => api.get('/planner/all'),
  getDay:       (id)  => api.get(`/planner/day/${id}`),
  completeStep: (id,step) => api.post(`/planner/day/${id}/complete-step`, { step }),
  regenerate:   (id)  => api.post(`/planner/${id}/regenerate`),
  archive:      (id)  => api.delete(`/planner/${id}`),
};

export const dashboardApi = {
  get:      () => api.get('/dashboard'),
  progress: () => api.get('/dashboard/progress'),
};

export const notesApi = {
  generate:   (dayId) => api.post(`/notes/generate/${dayId}`),
  getByDay:   (dayId) => api.get(`/notes/day/${dayId}`),
  getAll:     ()      => api.get('/notes'),
};

export const quizApi = {
  generate:  (dayId)          => api.post(`/quiz/generate/${dayId}`),
  submit:    (dayId, answers)  => api.post(`/quiz/submit/${dayId}`, { answers }),
  getResult: (dayId)          => api.get(`/quiz/result/${dayId}`),
};

export const practiceApi = {
  generate:       (dayId)      => api.post(`/practice/generate/${dayId}`),
  recordAttempt:  (qId, data)  => api.post(`/practice/attempt/${qId}`, data),
  revealSolution: (qId)        => api.get(`/practice/solution/${qId}`),
};

export const downloadApi = {
  dayNotes:  (dayId)    => `/api/download/day/${dayId}`,
  planNotes: (planId)   => `/api/download/plan/${planId}`,
};

export const remindersApi = {
  getAll:   ()    => api.get('/reminders'),
  create:   (d)   => api.post('/reminders', d),
  markDone: (id)  => api.patch(`/reminders/${id}/done`),
  remove:   (id)  => api.delete(`/reminders/${id}`),
};

export const analyticsApi = {
  get: () => api.get('/analytics'),
};

export const adminApi = {
  getStats:        ()          => api.get('/admin/stats'),
  getUsers:        (params)    => api.get('/admin/users', { params }),
  getUserDetails:  (id)        => api.get(`/admin/users/${id}`),
  updateUser:      (id, data)  => api.patch(`/admin/users/${id}`, data),
  deleteUser:      (id)        => api.delete(`/admin/users/${id}`),
  getPlans:        (params)    => api.get('/admin/plans', { params }),
  getPlanDetails:  (id)        => api.get(`/admin/plans/${id}`),
  deletePlan:      (id)        => api.delete(`/admin/plans/${id}`),
  regeneratePlan:  (id)        => api.post(`/admin/plans/${id}/regenerate`),
  getNotes:        (params)    => api.get('/admin/notes', { params }),
  deleteNote:      (id)        => api.delete(`/admin/notes/${id}`),
  regenerateNote:  (id)        => api.post(`/admin/notes/${id}/regenerate`),
  getQuizAnalytics:()           => api.get('/admin/quiz-analytics'),
  getReports:      ()          => api.get('/admin/reports'),
  getLogs:         (params)    => api.get('/admin/logs', { params }),
  clearLogs:       ()          => api.delete('/admin/logs'),
};
