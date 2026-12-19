import { useCallback, useState } from 'react';
import { DesktopIcon } from './DesktopIcon';
import { DriveIcon, TrashIcon } from './icons';
import { useWindows } from '../context/WindowManagerContext';

interface DesktopIconState {
  id: string;
  label: string;
  type: 'drive' | 'trash';
  x: number;
  y: number;
}

const initialIcons: DesktopIconState[] = [
  { id: 'drive-c', label: 'C', type: 'drive', x: 20, y: 20 },
  { id: 'drive-d', label: 'D', type: 'drive', x: 20, y: 110 },
  { id: 'drive-e', label: 'E', type: 'drive', x: 20, y: 200 },
  { id: 'trash', label: 'Корзина', type: 'trash', x: 20, y: 290 },
];

export function Desktop() {
  const [icons, setIcons] = useState<DesktopIconState[]>(initialIcons);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { openWindow } = useWindows();

  const moveIcon = useCallback((id: string, x: number, y: number) => {
    setIcons((prev) => prev.map((i) => (i.id === id ? { ...i, x, y } : i)));
  }, []);

  const renameIcon = useCallback((id: string, newLabel: string) => {
    setIcons((prev) =>
      prev.map((i) => (i.id === id ? { ...i, label: newLabel } : i))
    );
  }, []);

  const openIcon = useCallback(
    (id: string) => {
      const icon = icons.find((i) => i.id === id);
      if (!icon) return;

      if (icon.type === 'drive') {
        openWindow({
          id: `window-${icon.id}`,
          title: `${icon.label}:\\`,
          icon: '💾',
          content: { kind: 'drive', driveId: icon.id },
          width: 520,
          height: 380,
        });
      } else {
        openWindow({
          id: 'window-trash',
          title: 'Корзина',
          icon: '🗑️',
          content: { kind: 'trash' },
          width: 400,
          height: 300,
        });
      }
    },
    [icons, openWindow]
  );

  return (
    <div className="desktop" onClick={() => setSelectedId(null)}>
      {icons.map((icon) => (
        <DesktopIcon
          key={icon.id}
          id={icon.id}
          label={icon.label}
          icon={icon.type === 'drive' ? <DriveIcon /> : <TrashIcon />}
          x={icon.x}
          y={icon.y}
          selected={selectedId === icon.id}
          onSelect={() => setSelectedId(icon.id)}
          onMove={moveIcon}
          onOpen={openIcon}
          onRename={renameIcon}
        />
      ))}
    </div>
  );
}
