import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { registerParticipant } from '../../api/auth';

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

const Registration = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const schoolDropdownRef = useRef<HTMLDivElement>(null);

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

  const [formData, setFormData] = useState({
    email: '',
    full_name: '',
    phone: '+7',
    telegram_username: '',
    school: '',
    school_custom: '',
    grade: 10 as 10 | 11,
    password: '',
    password_confirm: '',
  });
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const [schoolSearchQuery, setSchoolSearchQuery] = useState('');
  const [isCustomSchool, setIsCustomSchool] = useState(false);
  const customSchoolInputRef = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  const isKnownSchoolKey = (val: string) => val && SCHOOLS.some((s) => s.key === val);
  const filteredSchools = useMemo(() => {
    if (!schoolSearchQuery.trim()) return SCHOOLS;
    const q = schoolSearchQuery.toLowerCase();
    return SCHOOLS.filter((s) => s.name.toLowerCase().includes(q));
  }, [SCHOOLS, schoolSearchQuery]);

  const SCHOOL_GRADES = [
    { value: 10, label: t('personalInfo.grades.grade10') },
    { value: 11, label: t('personalInfo.grades.grade11') },
  ];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (schoolDropdownRef.current && !schoolDropdownRef.current.contains(e.target as Node)) {
        setSchoolDropdownOpen(false);
        setSchoolSearchQuery('');
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSchoolDropdownOpen(false);
    };
    if (schoolDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleEscape);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [schoolDropdownOpen]);

  useEffect(() => {
    if (isCustomSchool && customSchoolInputRef.current) {
      setTimeout(() => customSchoolInputRef.current?.focus(), 100);
    }
  }, [isCustomSchool]);

  const handleChange = (field: string, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handlePhoneChange = (value: string) => {
    handleChange('phone', formatPhoneNumber(value));
  };

  const handleTelegramChange = (value: string) => {
    const withoutAt = value.replace(/@/g, '');
    const valid = withoutAt.replace(/[^a-zA-Z0-9_]/g, '').substring(0, 32);
    handleChange('telegram_username', valid);
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email) newErrors.email = t('register.errors.emailRequired');
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = t('register.errors.emailInvalid');
    if (!formData.full_name.trim()) newErrors.full_name = t('register.errors.fullNameRequired');
    if (!formData.phone || formData.phone.replace(/\D/g, '').length < 10)
      newErrors.phone = t('register.errors.phoneRequired');
    else if (formData.phone.length < 18) newErrors.phone = t('register.errors.phoneInvalid');
    const telegramLen = formData.telegram_username.length;
    if (!telegramLen) newErrors.telegram_username = t('register.errors.telegramRequired');
    else if (telegramLen < 4 || telegramLen > 32)
      newErrors.telegram_username = t('register.errors.telegramInvalid');
    if (isCustomSchool) {
      if (!formData.school_custom.trim()) newErrors.school = t('register.errors.schoolCustomRequired');
    } else {
      if (!formData.school) newErrors.school = t('register.errors.schoolRequired');
    }
    if (!formData.password) newErrors.password = t('register.errors.passwordRequired');
    else if (formData.password.length < 8) newErrors.password = t('register.errors.passwordMinLength');
    if (formData.password !== formData.password_confirm)
      newErrors.password_confirm = t('register.errors.passwordConfirmMatch');
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError('');
    if (!validate()) return;
    setLoading(true);
    try {
      const schoolValue = isCustomSchool ? formData.school_custom.trim() : formData.school;
      const telegram = formData.telegram_username.startsWith('@')
        ? formData.telegram_username
        : '@' + formData.telegram_username;
      await registerParticipant({
        email: formData.email,
        full_name: formData.full_name.trim(),
        phone: formData.phone.replace(/\D/g, ''),
        telegram_username: telegram,
        school: schoolValue,
        grade: formData.grade,
        password: formData.password,
        password_confirm: formData.password_confirm,
      });
      navigate('/verify-email', { state: { email: formData.email } });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
        'Ошибка регистрации. Попробуйте еще раз.';
      setApiError(msg);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = (hasError: boolean) =>
    `width: 100%; padding: 8px; border-radius: 4px; box-sizing: border-box; border: ${hasError ? '1px solid red' : '1px solid #ccc'};`;
  const labelStyle = { display: 'block', marginBottom: '5px' };
  const errorStyle = { color: 'red', fontSize: '12px', marginTop: '5px' };

  return (
    <div style={{ maxWidth: '500px', margin: '50px auto', padding: '20px' }}>
      <h1 style={{ textAlign: 'center', marginBottom: '30px' }}>{t('register.title')}</h1>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.email')} *</label>
          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            placeholder={t('register.placeholderEmail')}
            style={{ ...inputStyle(!!errors.email) } as React.CSSProperties}
          />
          {errors.email && <div style={errorStyle}>{errors.email}</div>}
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.fullName')} *</label>
          <input
            type="text"
            value={formData.full_name}
            onChange={(e) => handleChange('full_name', e.target.value)}
            placeholder={t('register.placeholderFullName')}
            style={{ ...inputStyle(!!errors.full_name) } as React.CSSProperties}
          />
          {errors.full_name && <div style={errorStyle}>{errors.full_name}</div>}
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.phone')} *</label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) => handlePhoneChange(e.target.value)}
            placeholder={t('personalInfo.phonePlaceholder')}
            style={{ ...inputStyle(!!errors.phone) } as React.CSSProperties}
          />
          {errors.phone && <div style={errorStyle}>{errors.phone}</div>}
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.telegramUsername')} *</label>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#666' }}>
              @
            </span>
            <input
              type="text"
              value={formData.telegram_username}
              onChange={(e) => handleTelegramChange(e.target.value)}
              placeholder={t('register.placeholderTelegram')}
              style={{
                ...inputStyle(!!errors.telegram_username),
                paddingLeft: 28,
              } as React.CSSProperties}
              autoComplete="off"
            />
          </div>
          {errors.telegram_username && (
            <div style={errorStyle}>{errors.telegram_username}</div>
          )}
        </div>

        <div style={{ marginBottom: '15px' }} ref={schoolDropdownRef}>
          <label style={labelStyle}>{t('register.school')} *</label>
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => {
                setSchoolDropdownOpen((o) => !o);
                setSchoolSearchQuery('');
              }}
              style={{
                width: '100%',
                padding: '8px 32px 8px 8px',
                textAlign: 'left',
                borderRadius: 4,
                border: errors.school ? '1px solid red' : '1px solid #ccc',
                background: '#fff',
                cursor: 'pointer',
              }}
            >
              <span style={{ color: formData.school || isCustomSchool ? '#000' : '#888' }}>
                {isCustomSchool && formData.school_custom
                  ? formData.school_custom
                  : formData.school
                    ? t(`personalInfo.schools.${formData.school}`)
                    : t('personalInfo.selectSchool')}
              </span>
            </button>
            <span
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: schoolDropdownOpen ? 'translateY(-50%) rotate(180deg)' : 'translateY(-50%)',
                fontSize: 12,
              }}
            >
              ▼
            </span>
            {schoolDropdownOpen && (
              <div
                style={{
                  position: 'absolute',
                  zIndex: 50,
                  width: '100%',
                  marginTop: 4,
                  background: '#fff',
                  border: '1px solid #ccc',
                  borderRadius: 4,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                  maxHeight: 280,
                  overflow: 'hidden',
                }}
              >
                <div style={{ padding: 8, borderBottom: '1px solid #eee' }} onMouseDown={(e) => e.stopPropagation()}>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      value={schoolSearchQuery}
                      onChange={(e) => setSchoolSearchQuery(e.target.value)}
                      placeholder={t('personalInfo.selectSchool')}
                      style={{
                        width: '100%',
                        padding: '6px 8px',
                        border: '1px solid #ccc',
                        borderRadius: 4,
                        boxSizing: 'border-box',
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                    />
                  </div>
                </div>
                <div style={{ maxHeight: 220, overflowY: 'auto' }} onMouseDown={(e) => e.stopPropagation()}>
                  {filteredSchools.length > 0 ? (
                    filteredSchools.map((school) => (
                      <button
                        key={school.key}
                        type="button"
                        onClick={() => {
                          handleChange('school', school.key);
                          setIsCustomSchool(false);
                          setFormData((p) => ({ ...p, school_custom: '' }));
                          setSchoolDropdownOpen(false);
                          setSchoolSearchQuery('');
                        }}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          textAlign: 'left',
                          border: 'none',
                          background: formData.school === school.key && !isCustomSchool ? '#e6f3ff' : 'transparent',
                          cursor: 'pointer',
                        }}
                      >
                        {school.name}
                      </button>
                    ))
                  ) : (
                    <div style={{ padding: 12, color: '#888', textAlign: 'center' }}>
                      {t('personalInfo.noSchoolsFound')}
                    </div>
                  )}
                  <div style={{ borderTop: '1px solid #eee' }}>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomSchool(true);
                        handleChange('school', '');
                        setSchoolDropdownOpen(false);
                        setSchoolSearchQuery('');
                      }}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        textAlign: 'left',
                        border: 'none',
                        background: isCustomSchool ? '#e6f3ff' : 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      {t('personalInfo.schoolOther')}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
          {errors.school && <div style={errorStyle}>{errors.school}</div>}

          {isCustomSchool && (
            <div style={{ marginTop: 10 }}>
              <label style={labelStyle}>{t('personalInfo.customSchoolLabel')} *</label>
              <input
                ref={customSchoolInputRef}
                type="text"
                value={formData.school_custom}
                onChange={(e) => {
                  handleChange('school_custom', e.target.value);
                  if (errors.school) setErrors((p) => ({ ...p, school: '' }));
                }}
                placeholder={t('personalInfo.customSchoolPlaceholder')}
                maxLength={500}
                style={{ ...inputStyle(!!errors.school && !formData.school_custom.trim()) } as React.CSSProperties}
              />
            </div>
          )}
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.grade')} *</label>
          <select
            value={formData.grade}
            onChange={(e) => handleChange('grade', parseInt(e.target.value, 10) as 10 | 11)}
            style={{ ...inputStyle(false), padding: '8px' } as React.CSSProperties}
          >
            <option value="">{t('personalInfo.selectGrade')}</option>
            {SCHOOL_GRADES.map((g) => (
              <option key={g.value} value={g.value}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.password')} *</label>
          <input
            type="password"
            value={formData.password}
            onChange={(e) => handleChange('password', e.target.value)}
            style={{ ...inputStyle(!!errors.password) } as React.CSSProperties}
          />
          {errors.password && <div style={errorStyle}>{errors.password}</div>}
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={labelStyle}>{t('register.passwordConfirm')} *</label>
          <input
            type="password"
            value={formData.password_confirm}
            onChange={(e) => handleChange('password_confirm', e.target.value)}
            style={{ ...inputStyle(!!errors.password_confirm) } as React.CSSProperties}
          />
          {errors.password_confirm && <div style={errorStyle}>{errors.password_confirm}</div>}
        </div>

        {apiError && (
          <div
            style={{
              color: 'red',
              marginBottom: 15,
              padding: 10,
              backgroundColor: '#ffe6e6',
              borderRadius: 4,
            }}
          >
            {apiError}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          style={{
            width: '100%',
            padding: 10,
            backgroundColor: loading ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: 4,
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: 16,
          }}
        >
          {loading ? t('register.submitting') : t('register.submit')}
        </button>
      </form>
    </div>
  );
};

export default Registration;
