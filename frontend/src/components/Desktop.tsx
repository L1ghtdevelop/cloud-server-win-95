import { useCallback, useState } from 'react';
import { DesktopIcon } from './DesktopIcon';
import { DriveIcon, TrashIcon } from './icons';
import { useWindows } from '../context/WindowManagerContext';
import { useFilesystem } from '../context/FilesystemContext';

export function Desktop() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { openWindow } = useWindows();
  const {
    drives,
    trashPos,
    moveDrive,
    renameDrive,
    moveTrash,
  } = useFilesystem();

  const openDrive = useCallback(
    (driveId: string, label: string) => {
      openWindow({
        id: `window-${driveId}`,
        title: `${label}:\\`,
        icon: '💿',
        content: { kind: 'drive', driveId },
        width: 560,
        height: 400,
      });
    },
    [openWindow]
  );

  const openTrash = useCallback(() => {
    openWindow({
      id: 'window-trash',
      title: 'Корзина',
      icon: '🗑️',
      content: { kind: 'trash' },
      width: 540,
      height: 360,
    });
  }, [openWindow]);

  return (
    <div className="desktop" onClick={() => setSelectedId(null)}>
      {drives.map((drive) => (
        <DesktopIcon
          key={drive.id}
          id={drive.id}
          label={drive.label}
          icon={<DriveIcon />}
          x={drive.x}
          y={drive.y}
          selected={selectedId === drive.id}
          onSelect={() => setSelectedId(drive.id)}
          onMove={moveDrive}
          onOpen={() => openDrive(drive.id, drive.label)}
          onRename={renameDrive}
        />
      ))}

      <DesktopIcon
        id="trash"
        label="Корзина"
        icon={<TrashIcon />}
        x={trashPos.x}
        y={trashPos.y}
        selected={selectedId === 'trash'}
        onSelect={() => setSelectedId('trash')}
        onMove={(_id, x, y) => moveTrash(x, y)}
        onOpen={openTrash}
        onRename={() => {
          // корзину не переименовываем
        }}
      />
    </div>
  );
}
