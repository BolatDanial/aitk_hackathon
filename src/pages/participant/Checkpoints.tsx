import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getMyTeam } from '../../api/teams';
import { getCheckpointStatus, getThemes, confirmCP0, submitCP1, submitCP2, submitCP3 } from '../../api/checkpoints';
import type { TeamDetail, CheckpointStatusResponse } from '../../types';

const Checkpoints: React.FC = () => {
  const { participant } = useAuth();
  const navigate = useNavigate();
  const [team, setTeam] = useState<TeamDetail | null>(null);
  const [checkpoints, setCheckpoints] = useState<CheckpointStatusResponse | null>(null);
  const [themes, setThemes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // CP0 state
  const [cp0Theme, setCp0Theme] = useState('');

  // CP1 state
  const [cp1Description, setCp1Description] = useState('');
  const [cp1TargetAudience, setCp1TargetAudience] = useState('');
  const [cp1MockupLink, setCp1MockupLink] = useState('');

  // CP2 state
  const [cp2GitUrl, setCp2GitUrl] = useState('');
  const [cp2ProgressDescription, setCp2ProgressDescription] = useState('');
  const [cp2LaunchInstructions, setCp2LaunchInstructions] = useState('');

  // CP3 state
  const [cp3GitUrl, setCp3GitUrl] = useState('');
  const [cp3FinalDescription, setCp3FinalDescription] = useState('');
  const [cp3PresentationLink, setCp3PresentationLink] = useState('');
  const [cp3File, setCp3File] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState<number | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load team data
      if (participant?.team_id) {
        try {
          const teamData = await getMyTeam();
          setTeam(teamData);
        } catch (err: any) {
          if (err.response?.status === 404) {
            navigate('/dashboard');
            return;
          }
          console.error('Failed to load team:', err);
        }
      } else {
        navigate('/dashboard');
        return;
      }

      // Load checkpoint statuses
      const checkpointData = await getCheckpointStatus();
      setCheckpoints(checkpointData);

      // Load themes for CP0
      try {
        const themesData = await getThemes();
        setThemes(Array.isArray(themesData) ? themesData : themesData.themes || []);
      } catch (err) {
        console.error('Failed to load themes:', err);
      }

      // Pre-fill forms with existing submission data
      if (checkpointData?.checkpoints) {
        (checkpointData.checkpoints as CheckpointStatusResponse['checkpoints']).forEach((cp: CheckpointStatusResponse['checkpoints'][number]) => {
          if (cp.submission_data) {
            const data = cp.submission_data;
            if (cp.checkpoint_number === 0) {
              setCp0Theme((data.theme as string) || '');
            } else if (cp.checkpoint_number === 1) {
              setCp1Description((data.description as string) || '');
              setCp1TargetAudience((data.target_audience as string) || '');
              setCp1MockupLink((data.mockup_link as string) || '');
            } else if (cp.checkpoint_number === 2) {
              setCp2GitUrl((data.git_url as string) || '');
              setCp2ProgressDescription((data.progress_description as string) || '');
              setCp2LaunchInstructions((data.launch_instructions as string) || '');
            } else if (cp.checkpoint_number === 3) {
              setCp3GitUrl((data.git_url as string) || '');
              setCp3FinalDescription((data.final_description as string) || '');
              setCp3PresentationLink((data.presentation_link as string) || '');
            }
          }
        });
      }
    } catch (err: any) {
      console.error('Failed to load data:', err);
      setError('Не удалось загрузить данные');
    } finally {
      setLoading(false);
    }
  };

  const isDeadlinePassed = (deadline: string | null): boolean => {
    if (!deadline) return false;
    return new Date(deadline) < new Date();
  };

  const isDisabled = (checkpointNumber: number): boolean => {
    if (!team?.team.is_captain) return true;
    const cp = checkpoints?.checkpoints.find((c) => c.checkpoint_number === checkpointNumber);
    if (!cp) return true;
    if (isDeadlinePassed(cp.deadline || '')) return true;
    return false;
  };

  const handleCP0Submit = async () => {
    if (!cp0Theme.trim()) {
      setError('Выберите тему');
      return;
    }

    try {
      setSubmitting(0);
      setError(null);
      await confirmCP0(cp0Theme);
      await loadData();
      alert('Тема успешно подтверждена');
    } catch (err: any) {
      console.error('Failed to confirm CP0:', err);
      setError(err.response?.data?.detail || 'Не удалось подтвердить тему');
    } finally {
      setSubmitting(null);
    }
  };

  const handleCP1Submit = async () => {
    if (!cp1Description.trim() || !cp1TargetAudience.trim()) {
      setError('Заполните все обязательные поля');
      return;
    }

    try {
      setSubmitting(1);
      setError(null);
      await submitCP1({
        description: cp1Description,
        target_audience: cp1TargetAudience,
        mockup_link: cp1MockupLink || undefined,
      });
      await loadData();
      alert('Чекпоинт 1 успешно отправлен');
    } catch (err: any) {
      console.error('Failed to submit CP1:', err);
      setError(err.response?.data?.detail || 'Не удалось отправить чекпоинт 1');
    } finally {
      setSubmitting(null);
    }
  };

  const handleCP2Submit = async () => {
    if (!cp2GitUrl.trim() || !cp2ProgressDescription.trim()) {
      setError('Заполните все обязательные поля');
      return;
    }

    try {
      setSubmitting(2);
      setError(null);
      await submitCP2({
        git_url: cp2GitUrl,
        progress_description: cp2ProgressDescription,
        launch_instructions: cp2LaunchInstructions || undefined,
      });
      await loadData();
      alert('Чекпоинт 2 успешно отправлен');
    } catch (err: any) {
      console.error('Failed to submit CP2:', err);
      setError(err.response?.data?.detail || 'Не удалось отправить чекпоинт 2');
    } finally {
      setSubmitting(null);
    }
  };

  const handleCP3Submit = async () => {
    if (!cp3GitUrl.trim() || !cp3FinalDescription.trim()) {
      setError('Заполните все обязательные поля');
      return;
    }

    try {
      setSubmitting(3);
      setError(null);

      const formData = new FormData();
      formData.append('git_url', cp3GitUrl);
      formData.append('final_description', cp3FinalDescription);
      if (cp3PresentationLink) {
        formData.append('presentation_link', cp3PresentationLink);
      }
      if (cp3File) {
        formData.append('file', cp3File);
      }

      await submitCP3(formData);
      await loadData();
      alert('Чекпоинт 3 успешно отправлен');
    } catch (err: any) {
      console.error('Failed to submit CP3:', err);
      setError(err.response?.data?.detail || 'Не удалось отправить чекпоинт 3');
    } finally {
      setSubmitting(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '20px' }}>
        <p>Загрузка...</p>
      </div>
    );
  }

  if (!team) {
    return (
      <div style={{ padding: '20px' }}>
        <p>Команда не найдена</p>
      </div>
    );
  }

  const getCPStatus = (checkpointNumber: number) => {
    return checkpoints?.checkpoints.find((c) => c.checkpoint_number === checkpointNumber);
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

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Чекпоинты</h1>
        <button onClick={() => navigate('/dashboard')} style={{ padding: '8px 16px', cursor: 'pointer' }}>
          Назад к панели
        </button>
      </div>

      {error && (
        <div style={{ padding: '10px', backgroundColor: '#fee', color: '#c33', marginBottom: '20px', borderRadius: '4px' }}>
          {error}
        </div>
      )}

      {!team.team.is_captain && (
        <div style={{ padding: '10px', backgroundColor: '#fef3c7', color: '#92400e', marginBottom: '20px', borderRadius: '4px' }}>
          Только капитан команды может отправлять чекпоинты
        </div>
      )}

      {/* CP0 */}
      <div
        style={{
          marginBottom: '30px',
          padding: '20px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          backgroundColor: '#fff',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2>Чекпоинт 0: Выбор темы</h2>
          {getCPStatus(0) && (
            <span style={{ color: getCPStatus(0)?.status === 'approved' ? '#22c55e' : '#f59e0b' }}>
              {getStatusLabel(getCPStatus(0)?.status || null)}
            </span>
          )}
        </div>

        {getCPStatus(0)?.deadline && (
          <p>
            <strong>Дедлайн:</strong> {new Date(getCPStatus(0)!.deadline!).toLocaleString('ru-RU')}
            {getCPStatus(0)?.time_remaining && (
              <span style={{ marginLeft: '10px', color: '#666' }}>
                (Осталось: {getCPStatus(0)!.time_remaining})
              </span>
            )}
          </p>
        )}

        {getCPStatus(0)?.rejection_reason && (
          <div style={{ padding: '10px', backgroundColor: '#fee', color: '#c33', marginBottom: '15px', borderRadius: '4px' }}>
            <strong>Причина отклонения:</strong> {getCPStatus(0)!.rejection_reason}
          </div>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Тема *</strong>
            <select
              value={cp0Theme}
              onChange={(e) => setCp0Theme(e.target.value)}
              disabled={isDisabled(0) || getCPStatus(0)?.status === 'approved'}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(0) || getCPStatus(0)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            >
              <option value="">Выберите тему</option>
              {themes.map((theme, idx) => (
                <option key={idx} value={theme}>
                  {theme}
                </option>
              ))}
            </select>
          </label>
        </div>

        <button
          onClick={handleCP0Submit}
          disabled={isDisabled(0) || submitting === 0 || getCPStatus(0)?.status === 'approved' || !cp0Theme}
          style={{
            padding: '10px 20px',
            cursor: isDisabled(0) || submitting === 0 || getCPStatus(0)?.status === 'approved' || !cp0Theme ? 'not-allowed' : 'pointer',
            backgroundColor: isDisabled(0) || submitting === 0 || getCPStatus(0)?.status === 'approved' ? '#9ca3af' : '#22c55e',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
          }}
        >
          {submitting === 0 ? 'Отправка...' : 'Подтвердить тему'}
        </button>
      </div>

      {/* CP1 */}
      <div
        style={{
          marginBottom: '30px',
          padding: '20px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          backgroundColor: '#fff',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2>Чекпоинт 1: Описание проекта</h2>
          {getCPStatus(1) && (
            <span style={{ color: getCPStatus(1)?.status === 'approved' ? '#22c55e' : '#f59e0b' }}>
              {getStatusLabel(getCPStatus(1)?.status || null)}
            </span>
          )}
        </div>

        {getCPStatus(1)?.deadline && (
          <p>
            <strong>Дедлайн:</strong> {new Date(getCPStatus(1)!.deadline!).toLocaleString('ru-RU')}
            {getCPStatus(1)?.time_remaining && (
              <span style={{ marginLeft: '10px', color: '#666' }}>
                (Осталось: {getCPStatus(1)!.time_remaining})
              </span>
            )}
          </p>
        )}

        {getCPStatus(1)?.rejection_reason && (
          <div style={{ padding: '10px', backgroundColor: '#fee', color: '#c33', marginBottom: '15px', borderRadius: '4px' }}>
            <strong>Причина отклонения:</strong> {getCPStatus(1)!.rejection_reason}
          </div>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Описание проекта *</strong>
            <textarea
              value={cp1Description}
              onChange={(e) => setCp1Description(e.target.value)}
              disabled={isDisabled(1) || getCPStatus(1)?.status === 'approved'}
              rows={5}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(1) || getCPStatus(1)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Целевая аудитория *</strong>
            <textarea
              value={cp1TargetAudience}
              onChange={(e) => setCp1TargetAudience(e.target.value)}
              disabled={isDisabled(1) || getCPStatus(1)?.status === 'approved'}
              rows={3}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(1) || getCPStatus(1)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Ссылка на макет (опционально)</strong>
            <input
              type="url"
              value={cp1MockupLink}
              onChange={(e) => setCp1MockupLink(e.target.value)}
              disabled={isDisabled(1) || getCPStatus(1)?.status === 'approved'}
              placeholder="https://..."
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(1) || getCPStatus(1)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <button
          onClick={handleCP1Submit}
          disabled={isDisabled(1) || submitting === 1 || getCPStatus(1)?.status === 'approved'}
          style={{
            padding: '10px 20px',
            cursor: isDisabled(1) || submitting === 1 || getCPStatus(1)?.status === 'approved' ? 'not-allowed' : 'pointer',
            backgroundColor: isDisabled(1) || submitting === 1 || getCPStatus(1)?.status === 'approved' ? '#9ca3af' : '#22c55e',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
          }}
        >
          {submitting === 1 ? 'Отправка...' : 'Отправить чекпоинт 1'}
        </button>
      </div>

      {/* CP2 */}
      <div
        style={{
          marginBottom: '30px',
          padding: '20px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          backgroundColor: '#fff',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2>Чекпоинт 2: Прогресс разработки</h2>
          {getCPStatus(2) && (
            <span style={{ color: getCPStatus(2)?.status === 'approved' ? '#22c55e' : '#f59e0b' }}>
              {getStatusLabel(getCPStatus(2)?.status || null)}
            </span>
          )}
        </div>

        {getCPStatus(2)?.deadline && (
          <p>
            <strong>Дедлайн:</strong> {new Date(getCPStatus(2)!.deadline!).toLocaleString('ru-RU')}
            {getCPStatus(2)?.time_remaining && (
              <span style={{ marginLeft: '10px', color: '#666' }}>
                (Осталось: {getCPStatus(2)!.time_remaining})
              </span>
            )}
          </p>
        )}

        {getCPStatus(2)?.rejection_reason && (
          <div style={{ padding: '10px', backgroundColor: '#fee', color: '#c33', marginBottom: '15px', borderRadius: '4px' }}>
            <strong>Причина отклонения:</strong> {getCPStatus(2)!.rejection_reason}
          </div>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Git URL *</strong>
            <input
              type="url"
              value={cp2GitUrl}
              onChange={(e) => setCp2GitUrl(e.target.value)}
              disabled={isDisabled(2) || getCPStatus(2)?.status === 'approved'}
              placeholder="https://github.com/..."
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(2) || getCPStatus(2)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Описание прогресса *</strong>
            <textarea
              value={cp2ProgressDescription}
              onChange={(e) => setCp2ProgressDescription(e.target.value)}
              disabled={isDisabled(2) || getCPStatus(2)?.status === 'approved'}
              rows={5}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(2) || getCPStatus(2)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Инструкции по запуску (опционально)</strong>
            <textarea
              value={cp2LaunchInstructions}
              onChange={(e) => setCp2LaunchInstructions(e.target.value)}
              disabled={isDisabled(2) || getCPStatus(2)?.status === 'approved'}
              rows={3}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(2) || getCPStatus(2)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <button
          onClick={handleCP2Submit}
          disabled={isDisabled(2) || submitting === 2 || getCPStatus(2)?.status === 'approved'}
          style={{
            padding: '10px 20px',
            cursor: isDisabled(2) || submitting === 2 || getCPStatus(2)?.status === 'approved' ? 'not-allowed' : 'pointer',
            backgroundColor: isDisabled(2) || submitting === 2 || getCPStatus(2)?.status === 'approved' ? '#9ca3af' : '#22c55e',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
          }}
        >
          {submitting === 2 ? 'Отправка...' : 'Отправить чекпоинт 2'}
        </button>
      </div>

      {/* CP3 */}
      <div
        style={{
          marginBottom: '30px',
          padding: '20px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          backgroundColor: '#fff',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <h2>Чекпоинт 3: Финальная версия</h2>
          {getCPStatus(3) && (
            <span style={{ color: getCPStatus(3)?.status === 'approved' ? '#22c55e' : '#f59e0b' }}>
              {getStatusLabel(getCPStatus(3)?.status || null)}
            </span>
          )}
        </div>

        {getCPStatus(3)?.deadline && (
          <p>
            <strong>Дедлайн:</strong> {new Date(getCPStatus(3)!.deadline!).toLocaleString('ru-RU')}
            {getCPStatus(3)?.time_remaining && (
              <span style={{ marginLeft: '10px', color: '#666' }}>
                (Осталось: {getCPStatus(3)!.time_remaining})
              </span>
            )}
          </p>
        )}

        {getCPStatus(3)?.rejection_reason && (
          <div style={{ padding: '10px', backgroundColor: '#fee', color: '#c33', marginBottom: '15px', borderRadius: '4px' }}>
            <strong>Причина отклонения:</strong> {getCPStatus(3)!.rejection_reason}
          </div>
        )}

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Git URL *</strong>
            <input
              type="url"
              value={cp3GitUrl}
              onChange={(e) => setCp3GitUrl(e.target.value)}
              disabled={isDisabled(3) || getCPStatus(3)?.status === 'approved'}
              placeholder="https://github.com/..."
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(3) || getCPStatus(3)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Финальное описание *</strong>
            <textarea
              value={cp3FinalDescription}
              onChange={(e) => setCp3FinalDescription(e.target.value)}
              disabled={isDisabled(3) || getCPStatus(3)?.status === 'approved'}
              rows={5}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(3) || getCPStatus(3)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Ссылка на презентацию (опционально)</strong>
            <input
              type="url"
              value={cp3PresentationLink}
              onChange={(e) => setCp3PresentationLink(e.target.value)}
              disabled={isDisabled(3) || getCPStatus(3)?.status === 'approved'}
              placeholder="https://..."
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(3) || getCPStatus(3)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>
            <strong>Файл (опционально)</strong>
            <input
              type="file"
              onChange={(e) => setCp3File(e.target.files?.[0] || null)}
              disabled={isDisabled(3) || getCPStatus(3)?.status === 'approved'}
              style={{
                width: '100%',
                padding: '8px',
                marginTop: '5px',
                boxSizing: 'border-box',
                backgroundColor: isDisabled(3) || getCPStatus(3)?.status === 'approved' ? '#f3f4f6' : '#fff',
              }}
            />
          </label>
        </div>

        <button
          onClick={handleCP3Submit}
          disabled={isDisabled(3) || submitting === 3 || getCPStatus(3)?.status === 'approved'}
          style={{
            padding: '10px 20px',
            cursor: isDisabled(3) || submitting === 3 || getCPStatus(3)?.status === 'approved' ? 'not-allowed' : 'pointer',
            backgroundColor: isDisabled(3) || submitting === 3 || getCPStatus(3)?.status === 'approved' ? '#9ca3af' : '#22c55e',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
          }}
        >
          {submitting === 3 ? 'Отправка...' : 'Отправить чекпоинт 3'}
        </button>
      </div>
    </div>
  );
};

export default Checkpoints;
