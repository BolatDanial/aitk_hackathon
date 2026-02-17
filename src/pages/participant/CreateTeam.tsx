import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { createTeam } from '../../api/teams';
import type { TeamMemberInput } from '../../types';

const formatPhoneNumber = (value: string): string => {
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('7')) digits = digits.substring(1);
  digits = digits.substring(0, 10);
  let formatted = '+7';
  if (digits.length > 0) {
    formatted += ' (' + digits.substring(0, Math.min(3, digits.length));
    if (digits.length > 3) formatted += ')';
  }
  if (digits.length > 3) formatted += ' ' + digits.substring(3, Math.min(6, digits.length));
  if (digits.length > 6) formatted += '-' + digits.substring(6, Math.min(8, digits.length));
  if (digits.length > 8) formatted += '-' + digits.substring(8, Math.min(10, digits.length));
  return formatted;
};

const emptyMember = (): TeamMemberInput => ({
  email: '',
  full_name: '',
  phone: '+7',
  telegram_username: '',
  school: '',
  grade: 10,
});

export default function CreateTeam() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [teamName, setTeamName] = useState('');
  const [members, setMembers] = useState<TeamMemberInput[]>([emptyMember()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const SCHOOLS = useMemo(() => {
    const schools: Array<{ key: string; name: string }> = [];
    for (let i = 1; i <= 224; i++) {
      try {
        const schoolKey = `school${i}`;
        const schoolName = t(`personalInfo.schools.${schoolKey}`);
        if (schoolName && !schoolName.startsWith('personalInfo.schools.')) {
          schools.push({ key: schoolKey, name: schoolName });
        }
      } catch {
        /* skip */
      }
    }
    ['schoolNIS1', 'schoolNIS2', 'schoolRPMS', 'schoolKTL'].forEach((key) => {
      const name = t(`personalInfo.schools.${key}`);
      if (name && !name.startsWith('personalInfo.schools.')) schools.push({ key, name });
    });
    return schools;
  }, [t]);

  const isSchoolKey = (val: string) => val && SCHOOLS.some((s) => s.key === val);

  const addMember = () => {
    if (members.length < 3) setMembers([...members, emptyMember()]);
  };

  const removeMember = (index: number) => {
    if (members.length > 1) setMembers(members.filter((_, i) => i !== index));
  };

  const updateMember = (index: number, field: keyof TeamMemberInput, value: string | number) => {
    const updated = [...members];
    (updated[index] as Record<string, unknown>)[field] = value;
    setMembers(updated);
  };

  const handlePhoneChange = (index: number, value: string) => {
    updateMember(index, 'phone', formatPhoneNumber(value));
  };

  const handleTelegramChange = (index: number, value: string) => {
    const withoutAt = value.replace(/@/g, '');
    const valid = withoutAt.replace(/[^a-zA-Z0-9_]/g, '').substring(0, 32);
    updateMember(index, 'telegram_username', valid);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!teamName.trim()) {
      setError('Введите название команды');
      return;
    }
    for (let i = 0; i < members.length; i++) {
      const m = members[i];
      if (!m.full_name?.trim() || !m.email?.trim() || !m.phone || !m.telegram_username) {
        setError(`Заполните все обязательные поля для участника ${i + 1}`);
        return;
      }
      if (!m.school?.trim()) {
        setError(`Укажите школу для участника ${i + 1}`);
        return;
      }
    }
    setLoading(true);
    try {
      const payload = members.map((m) => ({
        ...m,
        phone: m.phone.replace(/\D/g, ''),
        telegram_username: m.telegram_username.startsWith('@') ? m.telegram_username : '@' + m.telegram_username,
      }));
      await createTeam(teamName, payload);
      navigate('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Ошибка при создании команды';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Создать команду</h1>
      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label>Название команды *</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Введите название команды"
            />
          </div>
        </div>

        <h2 style={{ marginBottom: 16, fontSize: 18 }}>Участники ({members.length}/3)</h2>

        {members.map((member, index) => (
          <div key={index} className="member-card">
            <div className="member-card-header">
              <strong>Участник {index + 1}</strong>
              {members.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '4px 12px', fontSize: 12 }}
                  onClick={() => removeMember(index)}
                >
                  Удалить
                </button>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>ФИО *</label>
                <input
                  type="text"
                  value={member.full_name}
                  onChange={(e) => updateMember(index, 'full_name', e.target.value)}
                  placeholder="Иванов Иван Иванович"
                />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  value={member.email}
                  onChange={(e) => updateMember(index, 'email', e.target.value)}
                  placeholder="email@example.com"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Телефон *</label>
                <input
                  type="tel"
                  value={member.phone}
                  onChange={(e) => handlePhoneChange(index, e.target.value)}
                  placeholder={t('personalInfo.phonePlaceholder')}
                />
              </div>
              <div className="form-group">
                <label>Telegram *</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#666' }}>@</span>
                  <input
                    type="text"
                    value={member.telegram_username}
                    onChange={(e) => handleTelegramChange(index, e.target.value)}
                    placeholder="username"
                    style={{ paddingLeft: 28, width: '100%', boxSizing: 'border-box' }}
                  />
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Школа *</label>
                <select
                  value={isSchoolKey(member.school) ? member.school : 'other'}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'other') updateMember(index, 'school', '');
                    else updateMember(index, 'school', val);
                  }}
                >
                  <option value="">{t('personalInfo.selectSchool')}</option>
                  {SCHOOLS.map((s) => (
                    <option key={s.key} value={s.key}>{s.name}</option>
                  ))}
                  <option value="other">{t('personalInfo.schoolOther')}</option>
                </select>
                {!isSchoolKey(member.school) && (
                  <input
                    type="text"
                    value={member.school}
                    onChange={(e) => updateMember(index, 'school', e.target.value)}
                    placeholder={t('personalInfo.customSchoolPlaceholder')}
                    style={{ marginTop: 8 }}
                  />
                )}
              </div>
              <div className="form-group">
                <label>Класс *</label>
                <div className="radio-group" style={{ marginTop: 8 }}>
                  <label>
                    <input
                      type="radio"
                      checked={member.grade === 10}
                      onChange={() => updateMember(index, 'grade', 10)}
                    /> {t('personalInfo.grades.grade10')}
                  </label>
                  <label>
                    <input
                      type="radio"
                      checked={member.grade === 11}
                      onChange={() => updateMember(index, 'grade', 11)}
                    /> {t('personalInfo.grades.grade11')}
                  </label>
                </div>
              </div>
            </div>
          </div>
        ))}

        {members.length < 3 && (
          <button type="button" className="btn btn-secondary" onClick={addMember} style={{ marginBottom: 20 }}>
            + Добавить участника
          </button>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Создание...' : 'Создать команду'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
