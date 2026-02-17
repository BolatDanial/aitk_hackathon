import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTeamProject, submitScore } from '../../api/jury';

interface Submission {
  checkpoint_number: number;
  status: string;
  submitted_at: string;
  submission_data: Record<string, unknown>;
  files?: Array<{
    file_id: number;
    filename: string;
    file_url: string;
  }>;
}

interface TeamProjectResponse {
  team: {
    team_id: number;
    team_name: string;
    captain_name: string;
    theme: string | null;
  };
  submissions: Submission[];
  current_score?: {
    scores: Record<string, number>;
    comments: string | null;
  };
}

const ProjectReview: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const teamId = Number(id);

  const [projectData, setProjectData] = useState<TeamProjectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({
    innovation: 0,
    technical_quality: 0,
    presentation: 0,
    usefulness: 0,
  });
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (teamId) {
      loadProject();
    }
  }, [teamId]);

  const loadProject = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getTeamProject(teamId);
      setProjectData(data);
      if (data.current_score) {
        setScores(data.current_score.scores);
        setComments(data.current_score.comments || '');
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки проекта');
    } finally {
      setLoading(false);
    }
  };

  const handleScoreChange = (criterion: string, value: number) => {
    const numValue = Math.max(0, Math.min(10, Number(value)));
    setScores({ ...scores, [criterion]: numValue });
  };

  const handleSubmit = async () => {
    try {
      setSubmitting(true);
      setError(null);
      await submitScore(teamId, {
        scores,
        comments: comments || undefined,
      });
      await loadProject();
      alert('Оценка успешно сохранена');
    } catch (err: any) {
      setError(err.message || 'Ошибка при сохранении оценки');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const getCriterionLabel = (key: string) => {
    const labels: Record<string, string> = {
      innovation: 'Инновационность',
      technical_quality: 'Техническое качество',
      presentation: 'Презентация',
      usefulness: 'Полезность',
    };
    return labels[key] || key;
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Загрузка...</div>;
  }

  if (error && !projectData) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{ color: 'red' }}>Ошибка: {error}</div>
        <button onClick={() => navigate('/jury')} style={{ marginTop: '10px' }}>
          Вернуться к списку команд
        </button>
      </div>
    );
  }

  if (!projectData) {
    return <div style={{ padding: '20px' }}>Проект не найден</div>;
  }

  const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);

  return (
    <div style={{ padding: '20px', maxWidth: '1200px' }}>
      <div style={{ marginBottom: '20px' }}>
        <button onClick={() => navigate('/jury')} style={{ padding: '8px 16px' }}>
          ← Назад к списку команд
        </button>
      </div>

      <h1>Оценка проекта: {projectData.team.team_name}</h1>

      {error && (
        <div style={{ color: 'red', marginBottom: '20px', padding: '10px', backgroundColor: '#ffe0e0' }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: '30px' }}>
        <h2>Информация о команде</h2>
        <div style={{ border: '1px solid #ddd', padding: '15px', borderRadius: '4px' }}>
          <p><strong>Название команды:</strong> {projectData.team.team_name}</p>
          <p><strong>Капитан:</strong> {projectData.team.captain_name}</p>
          <p><strong>Тема проекта:</strong> {projectData.team.theme || 'Не указана'}</p>
        </div>
      </div>

      <div style={{ marginBottom: '30px' }}>
        <h2>Одобренные заявки</h2>
        {projectData.submissions.length === 0 ? (
          <p>Нет одобренных заявок</p>
        ) : (
          projectData.submissions.map((submission, index) => (
            <div
              key={index}
              style={{
                border: '1px solid #ddd',
                padding: '15px',
                marginBottom: '15px',
                borderRadius: '4px',
              }}
            >
              <h3>Чекпоинт {submission.checkpoint_number}</h3>
              <p><strong>Дата подачи:</strong> {formatDate(submission.submitted_at)}</p>
              <div style={{ marginTop: '10px' }}>
                <pre style={{ backgroundColor: '#f5f5f5', padding: '10px', borderRadius: '4px', overflow: 'auto' }}>
                  {JSON.stringify(submission.submission_data, null, 2)}
                </pre>
              </div>
              {submission.files && submission.files.length > 0 && (
                <div style={{ marginTop: '10px' }}>
                  <strong>Файлы:</strong>
                  <ul style={{ marginTop: '5px' }}>
                    {submission.files.map((file) => (
                      <li key={file.file_id}>
                        <a
                          href={file.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: '#1976d2', textDecoration: 'underline' }}
                        >
                          {file.filename}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <div style={{ marginBottom: '30px' }}>
        <h2>Оценка проекта</h2>
        <div style={{ border: '1px solid #ddd', padding: '20px', borderRadius: '4px' }}>
          {Object.entries(scores).map(([key, value]) => (
            <div key={key} style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                {getCriterionLabel(key)}: {value}/10
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  value={value}
                  onChange={(e) => handleScoreChange(key, Number(e.target.value))}
                  style={{ flex: 1 }}
                />
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.5"
                  value={value}
                  onChange={(e) => handleScoreChange(key, Number(e.target.value))}
                  style={{ width: '60px', padding: '5px' }}
                />
              </div>
            </div>
          ))}

          <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #ddd' }}>
            <p style={{ fontSize: '18px', fontWeight: 'bold' }}>
              Общий балл: {totalScore}/40
            </p>
          </div>

          <div style={{ marginTop: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              Комментарии:
            </label>
            <textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Введите комментарии к проекту..."
              style={{
                width: '100%',
                minHeight: '120px',
                padding: '10px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <div style={{ marginTop: '20px' }}>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              style={{
                padding: '10px 24px',
                backgroundColor: '#1976d2',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                fontSize: '16px',
                cursor: submitting ? 'not-allowed' : 'pointer',
              }}
            >
              {submitting ? 'Сохранение...' : projectData.current_score ? 'Обновить оценку' : 'Сохранить оценку'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectReview;
