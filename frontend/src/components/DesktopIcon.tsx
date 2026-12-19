import { useRef, useState, useCallback, ReactNode } from 'react';
import { useDrag } from '../hooks/useDrag';

interface Props {
  id: string;
  label: string;
  icon: ReactNode;
  x: number;
  y: number;
  selected: boolean;
  onSelect: () => void;
  onMove: (id: string, x: number, y: number) => void;
  onOpen: (id: string) => void;
  onRename: (id: string, newLabel: string) => void;
}

export function DesktopIcon({
  id,
  label,
  icon,
  x,
  y,
  selected,
  onSelect,
  onMove,
  onOpen,
  onRename,
}: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(label);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);

  const handleIconMouseDown = useDrag(
    (dx, dy) => {
      if (editing || !startPosRef.current) return;
      onMove(id, startPosRef.current.x + dx, startPosRef.current.y + dy);
    },
    () => {
      startPosRef.current = { x, y };
    }
  );

  const commitEdit = useCallback(() => {
    setEditing(false);
    const trimmed = draft.trim();
    if (trimmed && trimmed !== label) {
      onRename(id, trimmed);
    } else {
      setDraft(label);
    }
  }, [draft, label, id, onRename]);

  return (
    <div
      className="desktop-icon"
      style={{ position: 'absolute', left: x, top: y, width: 88 }}
      onMouseDown={(e) => {
        if (editing) return;
        e.stopPropagation();
        onSelect();
        handleIconMouseDown(e);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <div
        className={`desktop-icon-image ${selected ? 'selected' : ''}`}
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (!editing) onOpen(id);
        }}
      >
        {icon}
      </div>

      {editing ? (
        <input
          className="desktop-icon-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') {
              setDraft(label);
              setEditing(false);
            }
          }}
          autoFocus
          onFocus={(e) => e.currentTarget.select()}
        />
      ) : (
        <div
          className={`desktop-icon-label ${selected ? 'selected' : ''}`}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setDraft(label);
            setEditing(true);
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
}
