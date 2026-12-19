import { useEffect, useState } from 'react';
import { WindowState } from '../types/window';
import { useWindows } from '../context/WindowManagerContext';

interface Props {
  windows: WindowState[];
}

export function Taskbar({ windows }: Props) {
  const { focusWindow } = useWindows();
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="taskbar">
      <button className="win95-button taskbar-start">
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
      <div className="taskbar-clock">
        {time.toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </div>
    </div>
  );
}
