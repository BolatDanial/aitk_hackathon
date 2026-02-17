import api from '../utils/api';

export const registerParticipant = async (data: {
  email: string;
  full_name: string;
  phone: string;
  telegram_username: string;
  school: string;
  grade: number;
  password: string;
  password_confirm: string;
}) => {
  const response = await api.post('/api/hackathon/auth/register', data);
  return response.data;
};

export const verifyEmail = async (email: string, code: string) => {
  const response = await api.post('/api/hackathon/auth/verify-email', { email, code });
  return response.data;
};

export const resendCode = async (email: string) => {
  const response = await api.post('/api/hackathon/auth/resend-code', { email });
  return response.data;
};

export const login = async (email: string, password: string) => {
  const response = await api.post('/api/hackathon/auth/login', { email, password });
  return response.data;
};
