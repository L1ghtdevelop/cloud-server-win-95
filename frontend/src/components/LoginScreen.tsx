import { FormEvent, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function LoginScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && password !== confirm) {
      setError('Пароли не совпадают');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') await login(username, password);
      else await register(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode(mode === 'login' ? 'register' : 'login');
    setError('');
    setConfirm('');
  };

  return (
    <div className="login-screen">
      <form className="win95-window login-window" onSubmit={submit}>
        <div className="win95-titlebar active">
          <span className="win95-titlebar-icon">🔑</span>
          <span className="win95-titlebar-text">
            {mode === 'login' ? 'Вход в сеть' : 'Регистрация пользователя'}
          </span>
        </div>
        <div className="login-body">
          <div className="login-hint">
            {mode === 'login'
              ? 'Введите имя пользователя и пароль для входа в систему.'
              : 'Придумайте имя пользователя (3–32 символа: буквы, цифры, _) и пароль (от 4 символов).'}
          </div>
          <div className="login-row">
            <label htmlFor="login-username">Имя пользователя</label>
            <input
              id="login-username"
              className="win95-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
              disabled={busy}
              autoComplete="username"
            />
          </div>
          <div className="login-row">
            <label htmlFor="login-password">Пароль</label>
            <input
              id="login-password"
              className="win95-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={busy}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </div>
          {mode === 'register' && (
            <div className="login-row">
              <label htmlFor="login-confirm">Повторите пароль</label>
              <input
                id="login-confirm"
                className="win95-input"
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                disabled={busy}
                autoComplete="new-password"
              />
            </div>
          )}
          <div className="login-error">{error}</div>
          <div className="login-buttons">
            <button type="submit" className="win95-button" disabled={busy}>
              {busy ? '...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
            </button>
            <button type="button" className="win95-button" onClick={switchMode} disabled={busy}>
              {mode === 'login' ? 'Регистрация' : 'Назад'}
            </button>
          </div>
          <div className="login-note">
            Демо-режим: учётные данные хранятся в localStorage. После подключения API будет JWT.
          </div>
        </div>
      </form>
    </div>
  );
}
