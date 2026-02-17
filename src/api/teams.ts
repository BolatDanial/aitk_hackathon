import api from '../utils/api';
import type { TeamMemberInput } from '../types';

export const createTeam = async (teamName: string, members: TeamMemberInput[]) => {
  const response = await api.post('/api/hackathon/teams/create', {
    team_name: teamName,
    members,
  });
  return response.data;
};

export const getMyTeam = async () => {
  const response = await api.get('/api/hackathon/teams/my-team');
  return response.data;
};
