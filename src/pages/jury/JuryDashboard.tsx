import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getFinalistTeams } from '../../api/jury';
import type { JuryTeam } from '../../types';

const JuryDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<JuryTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTeams();
  }, []);

  const loadTeams = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getFinalistTeams();
      setTeams(response.teams || []);
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки команд');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Панель жюри</h1>
      <p style={{ marginBottom: '20px' }}>Список финалистов (50 команд)</p>

      {error && (
        <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe0e0' }}>
          Ошибка: {error}
        </div>
      )}

      {loading ? (
        <div>Загрузка...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {teams.length === 0 ? (
            <div>Команды не найдены</div>
          ) : (
            teams.map((team) => (
              <div
                key={team.team_id}
                onClick={() => navigate(`/jury/teams/${team.team_id}`)}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '20px',
                  cursor: 'pointer',
                  backgroundColor: 'white',
                  transition: 'box-shadow 0.2s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <h3 style={{ marginTop: 0, marginBottom: '10px' }}>{team.team_name}</h3>
                <p style={{ margin: '5px 0', color: '#666' }}>
                  <strong>Тема:</strong> {team.theme || 'Не указана'}
                </p>
                <p style={{ margin: '5px 0', color: '#666' }}>
                  <strong>Капитан:</strong> {team.captain_name}
                </p>
                <div style={{ marginTop: '15px' }}>
                  {team.scored ? (
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '5px 12px',
                        backgroundColor: '#4caf50',
                        color: 'white',
                        borderRadius: '12px',
                        fontSize: '14px',
                      }}
                    >
                      Оценено (балл: {team.score})
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '5px 12px',
                        backgroundColor: '#ff9800',
                        color: 'white',
                        borderRadius: '12px',
                        fontSize: '14px',
                      }}
                    >
                      Не оценено
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default JuryDashboard;
