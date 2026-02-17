import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { verifyEmail, resendCode } from '../../api/auth';

const EmailVerification = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    const emailFromState = (location.state as any)?.email;
    const urlParams = new URLSearchParams(location.search);
    const emailFromUrl = urlParams.get('email');
    
    const finalEmail = emailFromState || emailFromUrl || '';
    if (!finalEmail) {
      navigate('/register');
      return;
    }
    setEmail(finalEmail);
  }, [location, navigate]);

  const handleCodeChange = (index: number, value: string) => {
    if (value.length > 1) {
      return;
    }
    
    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    if (value && index < 5) {
      const nextInput = document.getElementById(`code-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      const prevInput = document.getElementById(`code-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      setCode(digits);
      const lastInput = document.getElementById('code-5');
      lastInput?.focus();
    }
  };

  const handleVerify = async () => {
    const codeString = code.join('');
    if (codeString.length !== 6) {
      setErrors('Введите полный код');
      return;
    }

    if (!/^\d{6}$/.test(codeString)) {
      setErrors('Код должен состоять из 6 цифр');
      return;
    }

    setErrors('');
    setLoading(true);

    try {
      await verifyEmail(email, codeString);
      navigate('/login');
    } catch (error: any) {
      setErrors(
        error.response?.data?.detail || 
        error.response?.data?.message || 
        'Неверный код. Попробуйте еще раз.'
      );
      setCode(['', '', '', '', '', '']);
      document.getElementById('code-0')?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    setResendSuccess(false);
    setErrors('');

    try {
      await resendCode(email);
      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 3000);
    } catch (error: any) {
      setErrors(
        error.response?.data?.detail || 
        error.response?.data?.message || 
        'Ошибка отправки кода. Попробуйте еще раз.'
      );
    } finally {
      setResendLoading(false);
    }
  };

  if (!email) {
    return null;
  }

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '20px' }}>
      <h1 style={{ textAlign: 'center', marginBottom: '30px' }}>Подтверждение email</h1>
      
      <p style={{ textAlign: 'center', marginBottom: '30px' }}>
        Введите код подтверждения, отправленный на <strong>{email}</strong>
      </p>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '20px' }}>
        {code.map((digit, index) => (
          <input
            key={index}
            id={`code-${index}`}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleCodeChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={index === 0 ? handlePaste : undefined}
            style={{
              width: '50px',
              height: '60px',
              textAlign: 'center',
              fontSize: '24px',
              border: errors ? '2px solid red' : '2px solid #ccc',
              borderRadius: '4px',
            }}
          />
        ))}
      </div>

      {errors && (
        <div style={{ color: 'red', textAlign: 'center', marginBottom: '15px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '4px' }}>
          {errors}
        </div>
      )}

      {resendSuccess && (
        <div style={{ color: 'green', textAlign: 'center', marginBottom: '15px', padding: '10px', backgroundColor: '#e6ffe6', borderRadius: '4px' }}>
          Код отправлен повторно
        </div>
      )}

      <button
        onClick={handleVerify}
        disabled={loading || code.join('').length !== 6}
        style={{
          width: '100%',
          padding: '12px',
          backgroundColor: loading || code.join('').length !== 6 ? '#ccc' : '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: loading || code.join('').length !== 6 ? 'not-allowed' : 'pointer',
          fontSize: '16px',
          marginBottom: '15px',
        }}
      >
        {loading ? 'Проверка...' : 'Подтвердить'}
      </button>

      <button
        onClick={handleResend}
        disabled={resendLoading}
        style={{
          width: '100%',
          padding: '10px',
          backgroundColor: 'transparent',
          color: '#007bff',
          border: '1px solid #007bff',
          borderRadius: '4px',
          cursor: resendLoading ? 'not-allowed' : 'pointer',
          fontSize: '14px',
        }}
      >
        {resendLoading ? 'Отправка...' : 'Отправить код повторно'}
      </button>
    </div>
  );
};

export default EmailVerification;
