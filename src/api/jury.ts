import api from '../utils/api';

export const getFinalistTeams = async () => {
  const response = await api.get('/api/hackathon/jury/teams');
  return response.data;
};

export const getTeamProject = async (teamId: number) => {
  const response = await api.get(`/api/hackathon/jury/teams/${teamId}`);
  return response.data;
};

export const submitScore = async (
  teamId: number,
  data: { scores: Record<string, number>; comments?: string }
) => {
  const response = await api.post(`/api/hackathon/jury/teams/${teamId}/score`, data);
  return response.data;
};
