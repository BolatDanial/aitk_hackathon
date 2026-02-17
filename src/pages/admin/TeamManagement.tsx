import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTeamDetails, reviewSubmission, disqualifyTeam } from '../../api/admin';

interface Submission {
  id: number;
  checkpoint: number;
  data: Record<string, unknown>;
  status: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  admin_comment: string | null;
}

interface Member {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  telegram_username: string;
  school: string;
  grade: number;
  is_captain: boolean;
}

interface TeamDetail {
  team: {
    id: number;
    name: string;
    status: string;
    current_checkpoint: number;
    theme: string | null;
    participation_confirmed: boolean;
    hackathon_start_time: string | null;
    created_at: string | null;
    deadlines: Record<string, string | null>;
  };
  members: Member[];
  submissions: Submission[];
}

const CP_NAMES = ['CP0 - Подтверждение', 'CP1 - Описание', 'CP2 - Git репозиторий', 'CP3 - Финальная сборка'];

export default function TeamManagement() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<TeamDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewComment, setReviewComment] = useState<Record<number, string>>({});
  const [rejectionReason, setRejectionReason] = useState<Record<number, string>>({});
  const [showDisqualify, setShowDisqualify] = useState(false);
  const [dqCheckpoint, setDqCheckpoint] = useState(0);
  const [dqReason, setDqReason] = useState('');
  const [dqComment, setDqComment] = useState('');

  useEffect(() => {
    loadData();
  }, [teamId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const result = await getTeamDetails(Number(teamId));
      setData(result);
    } catch {
      setError('Ошибка загрузки данных команды');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (submissionId: number, status: string) => {
    try {
      await reviewSubmission(Number(teamId), submissionId, {
        status,
        comment: reviewComment[submissionId] || undefined,
        rejection_reason: status === 'rejected' ? rejectionReason[submissionId] : undefined,
      });
      loadData();
    } catch {
      setError('Ошибка при рассмотрении заявки');
    }
  };

  const handleDisqualify = async () => {
    if (!dqReason) return;
    try {
      await disqualifyTeam(Number(teamId), {
        checkpoint: dqCheckpoint,
        template_code: `CP${dqCheckpoint}_REJECT`,
        reason: dqReason,
        admin_comment: dqComment || undefined,
      });
      loadData();
      setShowDisqualify(false);
    } catch {
      setError('Ошибка при дисквалификации');
    }
  };

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      pending: 'badge badge-warning',
      approved: 'badge badge-success',
      rejected: 'badge badge-danger',
      registered: 'badge badge-info',
      active: 'badge badge-success',
      disqualified: 'badge badge-danger',
      completed: 'badge badge-success',
    };
    const labels: Record<string, string> = {
      pending: 'На рассмотрении',
      approved: 'Одобрено',
      rejected: 'Отклонено',
      registered: 'Зарегистрирована',
      active: 'Активна',
      disqualified: 'Дисквалифицирована',
      completed: 'Завершена',
    };
    return <span className={map[s] || 'badge badge-secondary'}>{labels[s] || s}</span>;
  };

  if (loading) return <div className="loading">Загрузка...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (!data) return null;

  return (
    <div className="page-container">
      <button className="btn btn-secondary" onClick={() => navigate('/admin')} style={{ marginBottom: 16 }}>
        &larr; Назад к списку
      </button>

      <div className="card">
        <h1 className="page-title">Команда: {data.team.name}</h1>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 16 }}>
          <div><strong>Статус:</strong> {statusBadge(data.team.status)}</div>
          <div><strong>Чекпоинт:</strong> CP{data.team.current_checkpoint}</div>
          <div><strong>Тема:</strong> {data.team.theme || 'Не выбрана'}</div>
          <div><strong>Старт:</strong> {data.team.hackathon_start_time ? new Date(data.team.hackathon_start_time).toLocaleString('ru') : 'Не начат'}</div>
        </div>

        {data.team.status !== 'disqualified' && (
          <button className="btn btn-danger" onClick={() => setShowDisqualify(!showDisqualify)}>
            Дисквалифицировать
          </button>
        )}

        {showDisqualify && (
          <div className="card" style={{ marginTop: 16, background: '#fff5f5' }}>
            <h3 style={{ marginBottom: 12 }}>Дисквалификация</h3>
            <div className="form-group">
              <label>Чекпоинт-основание</label>
              <select value={dqCheckpoint} onChange={(e) => setDqCheckpoint(Number(e.target.value))}>
                <option value={0}>CP0</option>
                <option value={1}>CP1</option>
                <option value={2}>CP2</option>
                <option value={3}>CP3</option>
              </select>
            </div>
            <div className="form-group">
              <label>Причина *</label>
              <textarea value={dqReason} onChange={(e) => setDqReason(e.target.value)} placeholder="Укажите причину" />
            </div>
            <div className="form-group">
              <label>Комментарий</label>
              <textarea value={dqComment} onChange={(e) => setDqComment(e.target.value)} placeholder="Дополнительный комментарий" />
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-danger" onClick={handleDisqualify}>Подтвердить дисквалификацию</button>
              <button className="btn btn-secondary" onClick={() => setShowDisqualify(false)}>Отмена</button>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="card-title">Участники ({data.members.length})</h2>
        <table>
          <thead>
            <tr>
              <th>ФИО</th>
              <th>Email</th>
              <th>Телефон</th>
              <th>Telegram</th>
              <th>Школа</th>
              <th>Класс</th>
              <th>Роль</th>
            </tr>
          </thead>
          <tbody>
            {data.members.map((m) => (
              <tr key={m.id}>
                <td>{m.full_name}</td>
                <td>{m.email}</td>
                <td>{m.phone}</td>
                <td>{m.telegram_username}</td>
                <td>{m.school}</td>
                <td>{m.grade}</td>
                <td>{m.is_captain ? <strong>Капитан</strong> : 'Участник'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="card-title" style={{ marginTop: 24 }}>Чекпоинты</h2>
      {data.submissions.length === 0 ? (
        <div className="alert alert-info">Нет поданных заявок</div>
      ) : (
        data.submissions.map((sub) => (
          <div key={sub.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3>{CP_NAMES[sub.checkpoint] || `CP${sub.checkpoint}`}</h3>
              {statusBadge(sub.status)}
            </div>

            {sub.submitted_at && (
              <p style={{ fontSize: 13, color: '#888', marginBottom: 8 }}>
                Подано: {new Date(sub.submitted_at).toLocaleString('ru')}
              </p>
            )}

            {sub.data && (
              <div style={{ background: '#f8f9fa', padding: 12, borderRadius: 6, marginBottom: 12, fontSize: 14 }}>
                {Object.entries(sub.data).map(([key, value]) => (
                  <div key={key} style={{ marginBottom: 4 }}>
                    <strong>{key}:</strong> {typeof value === 'string' ? value : JSON.stringify(value)}
                  </div>
                ))}
              </div>
            )}

            {sub.rejection_reason && (
              <div className="alert alert-error">
                <strong>Причина отклонения:</strong> {sub.rejection_reason}
              </div>
            )}

            {sub.status === 'pending' && (
              <div style={{ borderTop: '1px solid #eee', paddingTop: 12, marginTop: 12 }}>
                <div className="form-group">
                  <label>Комментарий</label>
                  <textarea
                    value={reviewComment[sub.id] || ''}
                    onChange={(e) => setReviewComment({ ...reviewComment, [sub.id]: e.target.value })}
                    placeholder="Комментарий администратора"
                    style={{ minHeight: 60 }}
                  />
                </div>
                <div className="form-group">
                  <label>Причина отклонения (при отклонении)</label>
                  <input
                    type="text"
                    value={rejectionReason[sub.id] || ''}
                    onChange={(e) => setRejectionReason({ ...rejectionReason, [sub.id]: e.target.value })}
                    placeholder="Укажите причину"
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn btn-success" onClick={() => handleReview(sub.id, 'approved')}>
                    Одобрить
                  </button>
                  <button className="btn btn-danger" onClick={() => handleReview(sub.id, 'rejected')}>
                    Отклонить
                  </button>
                </div>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
