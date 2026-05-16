import api from './axios.js'

export const getIssues    = (projectId, params) => api.get(`/projects/${projectId}/issues`, { params })
export const createIssue  = (projectId, data)   => api.post(`/projects/${projectId}/issues`, data)
export const getIssue     = (projectId, num)    => api.get(`/projects/${projectId}/issues/${num}`)
export const updateIssue  = (projectId, num, data) => api.patch(`/projects/${projectId}/issues/${num}`, data)
export const deleteIssue  = (projectId, num)    => api.delete(`/projects/${projectId}/issues/${num}`)