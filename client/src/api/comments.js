import api from './axios.js'

export const addComment    = (projectId, issueNum, data) =>
  api.post(`/projects/${projectId}/issues/${issueNum}/comments`, data)
export const editComment   = (projectId, issueNum, commentId, data) =>
  api.patch(`/projects/${projectId}/issues/${issueNum}/comments/${commentId}`, data)
export const deleteComment = (projectId, issueNum, commentId) =>
  api.delete(`/projects/${projectId}/issues/${issueNum}/comments/${commentId}`)