import { ReactNode, useRef } from 'react';
import { WindowState } from '../types/window';
import { useDrag } from '../hooks/useDrag';

interface Props {
  windowState: WindowState;
  isActive: boolean;
  onClose: (id: string) => void;
  onFocus: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  children: ReactNode;
}

export function Window({
  windowState,
  isActive,
  onClose,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onMove,
  children,
}: Props) {
  const {
    id,
    title,
    icon,
    x,
    y,
    width,
    height,
    zIndex,
    minimized,
    maximized,
  } = windowState;

  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const handleTitleMouseDown = useDrag(
    (dx, dy) => {
      if (maximized || !startPosRef.current) return;
      onMove(id, startPosRef.current.x + dx, startPosRef.current.y + dy);
    },
    () => {
      startPosRef.current = { x, y };
      onFocus(id);
    }
  );

  if (minimized) return null;

  return (
    <div
      className="win95-window"
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        zIndex,
      }}
      onMouseDown={() => onFocus(id)}
    >
      <div
        className={`win95-titlebar ${isActive ? 'active' : ''}`}
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={() => onToggleMaximize(id)}
      >
        <span className="win95-titlebar-icon">{icon}</span>
        <span className="win95-titlebar-text">{title}</span>
        <div className="win95-titlebar-buttons">
          <button
            className="win95-titlebar-btn"
            aria-label="Свернуть"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize(id);
            }}
          >
            _
          </button>
          <button
            className="win95-titlebar-btn"
            aria-label="Развернуть"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMaximize(id);
            }}
          >
            □
          </button>
          <button
            className="win95-titlebar-btn"
            aria-label="Закрыть"
            onClick={(e) => {
              e.stopPropagation();
              onClose(id);
            }}
          >
            ✕
          </button>
        </div>
      </div>
      <div className="win95-window-content">{children}</div>
    </div>
  );
}
