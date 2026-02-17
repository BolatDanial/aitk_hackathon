import api from '../utils/api';

export const getCheckpointStatus = async () => {
  const response = await api.get('/api/hackathon/checkpoints/status');
  return response.data;
};

export const confirmCP0 = async (theme: string) => {
  const response = await api.post('/api/hackathon/checkpoints/cp0/confirm', { theme });
  return response.data;
};

export const submitCP1 = async (data: {
  description: string;
  target_audience: string;
  mockup_link?: string;
}) => {
  const response = await api.post('/api/hackathon/checkpoints/cp1/submit', data);
  return response.data;
};

export const submitCP2 = async (data: {
  git_url: string;
  progress_description: string;
  launch_instructions?: string;
}) => {
  const response = await api.post('/api/hackathon/checkpoints/cp2/submit', data);
  return response.data;
};

export const submitCP3 = async (formData: FormData) => {
  const response = await api.post('/api/hackathon/checkpoints/cp3/submit', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const getSchools = async (search?: string) => {
  const params = search ? { search } : {};
  const response = await api.get('/api/hackathon/schools', { params });
  return response.data;
};

export const getThemes = async () => {
  const response = await api.get('/api/hackathon/schools/themes');
  return response.data;
};
