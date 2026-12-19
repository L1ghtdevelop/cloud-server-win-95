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
  onResize: (id: string, x: number, y: number, width: number, height: number) => void;
  children: ReactNode;
}

type ResizeDir = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const MIN_WIDTH = 280;
const MIN_HEIGHT = 180;

export function Window({
  windowState,
  isActive,
  onClose,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onMove,
  onResize,
  children,
}: Props) {
  const { id, title, icon, x, y, width, height, zIndex, minimized, maximized } = windowState;
  const isExplorer = windowState.content.kind === 'drive' || windowState.content.kind === 'folder';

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

  const startResize = (e: React.MouseEvent, dir: ResizeDir) => {
    if (maximized || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus(id);

    const startX = e.clientX;
    const startY = e.clientY;
    const start = { x, y, width, height };

    const handleMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;

      let nx = start.x;
      let ny = start.y;
      let nw = start.width;
      let nh = start.height;

      if (dir.includes('e')) {
        nw = Math.max(MIN_WIDTH, start.width + dx);
      }
      if (dir.includes('s')) {
        nh = Math.max(MIN_HEIGHT, start.height + dy);
      }
      if (dir.includes('w')) {
        const candidateW = start.width - dx;
        if (candidateW >= MIN_WIDTH) {
          nw = candidateW;
          nx = start.x + dx;
        } else {
          nw = MIN_WIDTH;
          nx = start.x + (start.width - MIN_WIDTH);
        }
      }
      if (dir.includes('n')) {
        const candidateH = start.height - dy;
        if (candidateH >= MIN_HEIGHT) {
          nh = candidateH;
          ny = start.y + dy;
        } else {
          nh = MIN_HEIGHT;
          ny = start.y + (start.height - MIN_HEIGHT);
        }
      }
      onResize(id, nx, ny, nw, nh);
    };

    const handleUp = () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };

    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
  };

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
        display: minimized ? 'none' : undefined,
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
      <div className={`win95-window-content${isExplorer ? ' explorer-content' : ''}`}>
        {children}
      </div>

      {!maximized && (
        <>
          {(['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as ResizeDir[]).map((dir) => (
            <div
              key={dir}
              className={`win95-resize-handle ${dir}`}
              onMouseDown={(e) => startResize(e, dir)}
            />
          ))}
        </>
      )}
    </div>
  );
}
