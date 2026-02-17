import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import type { Participant } from '../types';

interface AuthContextType {
  participant: Participant | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (token: string, participant: Participant) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem('hackathon_token');
    const savedParticipant = localStorage.getItem('hackathon_participant');

    if (savedToken && savedParticipant) {
      setToken(savedToken);
      try {
        setParticipant(JSON.parse(savedParticipant));
      } catch {
        localStorage.removeItem('hackathon_participant');
      }
    }
  }, []);

  const loginFn = (newToken: string, newParticipant: Participant) => {
    setToken(newToken);
    setParticipant(newParticipant);
    localStorage.setItem('hackathon_token', newToken);
    localStorage.setItem('hackathon_participant', JSON.stringify(newParticipant));
  };

  const logout = () => {
    setToken(null);
    setParticipant(null);
    localStorage.removeItem('hackathon_token');
    localStorage.removeItem('hackathon_participant');
  };

  return (
    <AuthContext.Provider
      value={{
        participant,
        token,
        isAuthenticated: !!token,
        login: loginFn,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
