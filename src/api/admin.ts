import api from '../utils/api';

export const getTeams = async (params?: {
  status_filter?: string;
  checkpoint?: number;
  search?: string;
  skip?: number;
  limit?: number;
}) => {
  const response = await api.get('/api/hackathon/admin/teams', { params });
  return response.data;
};

export const getTeamDetails = async (teamId: number) => {
  const response = await api.get(`/api/hackathon/admin/teams/${teamId}`);
  return response.data;
};

export const reviewSubmission = async (
  teamId: number,
  submissionId: number,
  data: { status: string; comment?: string; rejection_reason?: string }
) => {
  const response = await api.post(
    `/api/hackathon/admin/teams/${teamId}/submissions/${submissionId}/review`,
    data
  );
  return response.data;
};

export const disqualifyTeam = async (
  teamId: number,
  data: {
    checkpoint: number;
    template_code: string;
    reason: string;
    admin_comment?: string;
  }
) => {
  const response = await api.post(`/api/hackathon/admin/teams/${teamId}/disqualify`, data);
  return response.data;
};
