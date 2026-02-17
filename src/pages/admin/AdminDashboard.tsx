import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTeams } from '../../api/admin';
import type { AdminTeam } from '../../types';

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [checkpointFilter, setCheckpointFilter] = useState<number | ''>('');
  const [skip, setSkip] = useState(0);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadTeams();
  }, [skip, statusFilter, checkpointFilter, search]);

  const loadTeams = async () => {
    try {
      setLoading(true);
      setError(null);
      const params: any = {
        skip,
        limit,
      };
      if (statusFilter) params.status_filter = statusFilter;
      if (checkpointFilter) params.checkpoint = checkpointFilter;
      if (search) params.search = search;

      const response = await getTeams(params);
      setTeams(response.teams || []);
      setTotal(response.total || 0);
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки команд');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setSkip(0);
    loadTeams();
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('');
    setCheckpointFilter('');
    setSkip(0);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      registered: 'Зарегистрирована',
      active: 'Активна',
      disqualified: 'Дисквалифицирована',
      completed: 'Завершена',
    };
    return labels[status] || status;
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Панель администратора</h1>

      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <input
          type="text"
          placeholder="Поиск по названию команды или капитану"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          style={{ padding: '8px', flex: '1', minWidth: '200px' }}
        />
        <button onClick={handleSearch}>Поиск</button>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setSkip(0);
          }}
          style={{ padding: '8px' }}
        >
          <option value="">Все статусы</option>
          <option value="registered">Зарегистрирована</option>
          <option value="active">Активна</option>
          <option value="disqualified">Дисквалифицирована</option>
          <option value="completed">Завершена</option>
        </select>

        <select
          value={checkpointFilter}
          onChange={(e) => {
            setCheckpointFilter(e.target.value === '' ? '' : Number(e.target.value));
            setSkip(0);
          }}
          style={{ padding: '8px' }}
        >
          <option value="">Все чекпоинты</option>
          <option value="1">Чекпоинт 1</option>
          <option value="2">Чекпоинт 2</option>
          <option value="3">Чекпоинт 3</option>
          <option value="4">Чекпоинт 4</option>
        </select>

        <button onClick={handleResetFilters}>Сбросить фильтры</button>
      </div>

      {error && (
        <div style={{ color: 'red', marginBottom: '20px' }}>
          Ошибка: {error}
        </div>
      )}

      {loading ? (
        <div>Загрузка...</div>
      ) : (
        <>
          <div style={{ marginBottom: '10px' }}>
            Всего команд: {total}
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #ddd' }}>
            <thead>
              <tr style={{ backgroundColor: '#f5f5f5' }}>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Название команды</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Капитан</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Статус</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Текущий чекпоинт</th>
                <th style={{ padding: '10px', border: '1px solid #ddd', textAlign: 'left' }}>Дата создания</th>
              </tr>
            </thead>
            <tbody>
              {teams.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: '20px', textAlign: 'center' }}>
                    Команды не найдены
                  </td>
                </tr>
              ) : (
                teams.map((team) => (
                  <tr
                    key={team.team_id}
                    onClick={() => navigate(`/admin/teams/${team.team_id}`)}
                    style={{ cursor: 'pointer', backgroundColor: 'white' }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f0f0f0')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'white')}
                  >
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>{team.team_name}</td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>{team.captain_name}</td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>{getStatusLabel(team.status)}</td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>{team.current_checkpoint}</td>
                    <td style={{ padding: '10px', border: '1px solid #ddd' }}>{formatDate(team.created_at)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          <div style={{ marginTop: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              onClick={() => setSkip(Math.max(0, skip - limit))}
              disabled={skip === 0}
              style={{ padding: '8px 16px' }}
            >
              Назад
            </button>
            <span>
              Страница {Math.floor(skip / limit) + 1} из {Math.ceil(total / limit)}
            </span>
            <button
              onClick={() => setSkip(skip + limit)}
              disabled={skip + limit >= total}
              style={{ padding: '8px 16px' }}
            >
              Вперед
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
