import api from './client';

export const getDepartmentQueue = (params = {}) =>
  api.get('/complaints/department-queue', { params });

export const getComplaintById = (id) =>
  api.get(`/complaints/${id}`);

export const updateComplaintStatus = (id, payload) =>
  api.patch(`/complaints/${id}/status`, payload);
