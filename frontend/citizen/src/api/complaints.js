import api from './client';

export const createComplaint = (formData) =>
  api.post('/complaints', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const getMyComplaints = (params = {}) =>
  api.get('/complaints/mine', { params });

export const getNearbyComplaints = (params) =>
  api.get('/complaints/nearby', { params });

export const getComplaintById = (id) =>
  api.get(`/complaints/${id}`);

export const upvoteComplaint = (id) =>
  api.post(`/complaints/${id}/upvote`);

export const removeUpvote = (id) =>
  api.delete(`/complaints/${id}/upvote`);
