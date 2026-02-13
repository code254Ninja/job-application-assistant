import axios from 'axios';

const API_BASE = 'http://localhost:3002/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Resume API
export const resumeApi = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return api.post('/resume/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getAll: () => api.get('/resume'),
  getOne: (id) => api.get(`/resume/${id}`),
  update: (id, data) => api.put(`/resume/${id}`, data),
  delete: (id) => api.delete(`/resume/${id}`),
};

// Jobs API
export const jobsApi = {
  search: (query, location) => api.get('/jobs/search', { params: { query, location } }),
  getAll: (limit, offset) => api.get('/jobs', { params: { limit, offset } }),
  getOne: (id) => api.get(`/jobs/${id}`),
  create: (data) => api.post('/jobs', data),
  delete: (id) => api.delete(`/jobs/${id}`),
};

// Applications API
export const applicationsApi = {
  getAll: (status, date) => api.get('/applications', { params: { status, date } }),
  getStats: () => api.get('/applications/stats'),
  getOne: (id) => api.get(`/applications/${id}`),
  create: (data) => api.post('/applications', data),
  update: (id, data) => api.put(`/applications/${id}`, data),
  markApplied: (id) => api.post(`/applications/${id}/apply`),
  delete: (id) => api.delete(`/applications/${id}`),
  updateDailyGoal: (target) => api.put('/applications/goals/daily', { target }),
};

// AI API
export const aiApi = {
  tailorResume: (resumeId, jobId) => api.post('/ai/tailor-resume', { resume_id: resumeId, job_id: jobId }),
  generateCoverLetter: (resumeId, jobId) => api.post('/ai/cover-letter', { resume_id: resumeId, job_id: jobId }),
  getMatchScore: (resumeId, jobId) => api.post('/ai/match-score', { resume_id: resumeId, job_id: jobId }),
  getStatus: () => api.get('/ai/status'),
  autoApply: (resumeId, jobIds) => api.post('/ai/auto-apply', { resume_id: resumeId, job_ids: jobIds }),
};

export default api;
