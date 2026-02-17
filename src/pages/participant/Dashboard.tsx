import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { getMyTeam } from '../../api/teams';
import { getCheckpointStatus } from '../../api/checkpoints';
import type { TeamDetail, CheckpointStatusResponse } from '../../types';

const Dashboard: React.FC = () => {
  const { t } = useTranslation();
  const { participant, logout } = useAuth();
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamDetail | null>(null);
  const [checkpoints, setCheckpoints] = useState<CheckpointStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load team data if participant has a team
      if (participant?.team_id) {
        try {
          const teamData = await getMyTeam();
          setTeam(teamData);
        } catch (err: any) {
          if (err.response?.status !== 404) {
            console.error('Failed to load team:', err);
          }
        }
      }

      // Load checkpoint statuses
      try {
        const checkpointData = await getCheckpointStatus();
        setCheckpoints(checkpointData);
      } catch (err: any) {
        console.error('Failed to load checkpoints:', err);
        setError('Не удалось загрузить статусы чекпоинтов');
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getStatusLabel = (status: string | null): string => {
    switch (status) {
      case 'approved':
        return 'Одобрено';
      case 'rejected':
        return 'Отклонено';
      case 'pending':
        return 'На проверке';
      case null:
        return 'Не отправлено';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string | null): string => {
    switch (status) {
      case 'approved':
        return '#22c55e';
      case 'rejected':
        return '#ef4444';
      case 'pending':
        return '#f59e0b';
      default:
        return '#6b7280';
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '20px' }}>
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Панель участника</h1>
        <button onClick={handleLogout} style={{ padding: '8px 16px', cursor: 'pointer' }}>
          Выйти
        </button>
      </div>

      {error && (
        <div style={{ padding: '10px', backgroundColor: '#fee', color: '#c33', marginBottom: '20px', borderRadius: '4px' }}>
          {error}
        </div>
      )}

      {/* Participant Info */}
      <div style={{ marginBottom: '30px', padding: '15px', border: '1px solid #ddd', borderRadius: '4px' }}>
        <h2>Информация об участнике</h2>
        <p><strong>Имя:</strong> {participant?.full_name}</p>
        <p><strong>Email:</strong> {participant?.email}</p>
        <p><strong>Роль:</strong> {participant?.is_captain ? 'Капитан' : 'Участник'}</p>
      </div>

      {/* Team Section */}
      {!participant?.team_id ? (
        <div style={{ marginBottom: '30px', padding: '15px', border: '1px solid #ddd', borderRadius: '4px' }}>
          <h2>Команда</h2>
          <p>У вас пока нет команды.</p>
          <Link to="/create-team">
            <button style={{ padding: '10px 20px', marginTop: '10px', cursor: 'pointer' }}>
              Создать команду
            </button>
          </Link>
        </div>
      ) : team ? (
        <div style={{ marginBottom: '30px', padding: '15px', border: '1px solid #ddd', borderRadius: '4px' }}>
          <h2>Информация о команде</h2>
          <p><strong>Название:</strong> {team.team.name}</p>
          <p><strong>Статус:</strong> {team.team.status}</p>
          <p><strong>Текущий чекпоинт:</strong> {team.team.current_checkpoint}</p>
          {team.team.theme && <p><strong>Тема:</strong> {team.team.theme}</p>}
          
          <h3 style={{ marginTop: '15px' }}>Участники команды:</h3>
          <ul>
            {team.members.map((member) => (
              <li key={member.id} style={{ marginBottom: '10px' }}>
                <strong>{member.full_name}</strong> ({member.email})
                {member.is_captain && <span style={{ color: '#f59e0b', marginLeft: '10px' }}>Капитан</span>}
                <br />
                <small>Телефон: {member.phone} | Telegram: {member.telegram_username} | Школа: {member.school ? (t(`personalInfo.schools.${member.school}`).startsWith('personalInfo.') ? member.school : t(`personalInfo.schools.${member.school}`)) : 'Не указана'} | Класс: {member.grade}</small>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div style={{ marginBottom: '30px', padding: '15px', border: '1px solid #ddd', borderRadius: '4px' }}>
          <p>Загрузка информации о команде...</p>
        </div>
      )}

      {/* Checkpoints Section */}
      {checkpoints && (
        <div style={{ marginBottom: '30px' }}>
          <h2>Статусы чекпоинтов</h2>
          {checkpoints.checkpoints.map((cp) => {
            const status = cp.status;
            const statusLabel = getStatusLabel(status);
            const statusColor = getStatusColor(status);
            
            return (
              <div
                key={cp.checkpoint_number}
                style={{
                  marginBottom: '15px',
                  padding: '15px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: status === 'approved' ? '#f0fdf4' : status === 'rejected' ? '#fef2f2' : '#fff'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h3>Чекпоинт {cp.checkpoint_number}</h3>
                  <span style={{ color: statusColor, fontWeight: 'bold' }}>{statusLabel}</span>
                </div>
                
                {cp.deadline && (
                  <p><strong>Дедлайн:</strong> {new Date(cp.deadline).toLocaleString('ru-RU')}</p>
                )}
                
                {cp.time_remaining && (
                  <p><strong>Осталось времени:</strong> {cp.time_remaining}</p>
                )}
                
                {cp.submitted_at && (
                  <p><strong>Отправлено:</strong> {new Date(cp.submitted_at).toLocaleString('ru-RU')}</p>
                )}
                
                {cp.rejection_reason && (
                  <p style={{ color: '#ef4444', marginTop: '10px' }}>
                    <strong>Причина отклонения:</strong> {cp.rejection_reason}
                  </p>
                )}
                
                {cp.admin_comment && (
                  <p style={{ marginTop: '10px' }}>
                    <strong>Комментарий администратора:</strong> {cp.admin_comment}
                  </p>
                )}
                
                <Link to={`/checkpoints`}>
                  <button
                    style={{
                      marginTop: '10px',
                      padding: '8px 16px',
                      cursor: 'pointer',
                      backgroundColor: status === 'approved' ? '#6b7280' : '#3b82f6',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px'
                    }}
                    disabled={status === 'approved'}
                  >
                    {status === 'approved' ? 'Одобрено' : status === null ? 'Отправить' : 'Просмотреть'}
                  </button>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
