import { useEffect, useRef, useState } from 'react';
import { WindowState } from '../types/window';
import { useWindows } from '../context/WindowManagerContext';
import { useAuth } from '../context/AuthContext';
import { MessageBox } from './MessageBox';

interface Props {
  windows: WindowState[];
}

export function Taskbar({ windows }: Props) {
  const { focusWindow } = useWindows();
  const { user, logout } = useAuth();
  const [time, setTime] = useState(new Date());
  const [startOpen, setStartOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  const startBtnRef = useRef<HTMLButtonElement>(null);
  const startMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!startOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (startBtnRef.current?.contains(target)) return;
      if (startMenuRef.current?.contains(target)) return;
      setStartOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [startOpen]);

  return (
    <>
      <div className="taskbar">
        <button
          ref={startBtnRef}
          className={`win95-button taskbar-start${startOpen ? ' active' : ''}`}
          onClick={() => setStartOpen((v) => !v)}
        >
          <span style={{ fontWeight: 'bold' }}>Пуск</span>
        </button>
        <div className="taskbar-separator" />
        <div className="taskbar-windows">
          {windows.map((w) => (
            <button
              key={w.id}
              className={`win95-button taskbar-window-btn ${!w.minimized ? 'active' : ''}`}
              onClick={() => focusWindow(w.id)}
              title={w.title}
            >
              <span className="taskbar-window-icon">{w.icon}</span>
              <span className="taskbar-window-title">{w.title}</span>
            </button>
          ))}
        </div>
        {user && (
          <div className="taskbar-user" title={`Пользователь: ${user.username}`}>
            <span>👤</span>
            <span>{user.username}</span>
          </div>
        )}
        <div className="taskbar-clock">
          {time.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>

      {startOpen && (
        <div className="start-menu" ref={startMenuRef}>
          <div className="start-menu-sidebar">Windows 95</div>
          <div className="start-menu-items">
            <button
              className="start-menu-item"
              onClick={() => {
                setStartOpen(false);
                setAboutOpen(true);
              }}
            >
              <span>ℹ️</span> О системе
            </button>
            <div className="start-menu-sep" />
            <button
              className="start-menu-item"
              onClick={() => {
                setStartOpen(false);
                setConfirmLogout(true);
              }}
            >
              <span>🚪</span> Выход из системы...
            </button>
          </div>
        </div>
      )}

      {aboutOpen && (
        <MessageBox
          title="О системе"
          message={`Windows 95 Cloud Storage\nВерсия 1.0 (портфолио)\nПользователь: ${user?.username ?? '—'}\n\nДемо-режим: данные хранятся локально в браузере.`}
          buttons={[{ label: 'ОК', onClick: () => setAboutOpen(false) }]}
          onClose={() => setAboutOpen(false)}
        />
      )}

      {confirmLogout && (
        <MessageBox
          title="Выход из системы"
          message="Вы действительно хотите выйти из системы?"
          buttons={[
            {
              label: 'Да',
              onClick: () => {
                setConfirmLogout(false);
                logout();
              },
            },
            { label: 'Нет', onClick: () => setConfirmLogout(false) },
          ]}
          onClose={() => setConfirmLogout(false)}
        />
      )}
    </>
  );
}
