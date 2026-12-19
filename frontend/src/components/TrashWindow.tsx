import { useEffect, useMemo, useState } from 'react';
import { useWindows } from '../context/WindowManagerContext';
import { TrashEntry, useFilesystem } from '../context/FilesystemContext';
import { MessageBox } from './MessageBox';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { FileIcon, FolderIcon } from './icons';
import { formatDateTime, formatSize } from '../utils/format';

interface TrashWindowProps {
  windowId: string;
}

interface DialogState {
  title: string;
  message: string;
  buttons: { label: string; onClick: () => void }[];
}

type SortColumn = 'name' | 'origin' | 'size' | 'date';

export function TrashWindow({ windowId }: TrashWindowProps) {
  const { setWindowTitle } = useWindows();
  const {
    listTrash,
    restoreFromTrash,
    deletePermanently,
    emptyTrash,
    getTrashBytes,
    getDrive,
  } = useFilesystem();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortColumn>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; itemId: string | null } | null>(null);

  useEffect(() => {
    setWindowTitle(windowId, 'Корзина');
  }, [setWindowTitle, windowId]);

  const items = useMemo(() => {
    const arr = [...listTrash()];
    arr.sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case 'name':
          cmp = a.entry.name.localeCompare(b.entry.name, 'ru', { sensitivity: 'base' });
          break;
        case 'origin':
          cmp = a.originalParentPath.localeCompare(b.originalParentPath, 'ru');
          break;
        case 'size':
          cmp = a.totalSize - b.totalSize;
          break;
        case 'date':
          cmp = a.trashedAt - b.trashedAt;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [listTrash, sortBy, sortDir]);

  const formatOrigin = (t: TrashEntry) => {
    const drive = getDrive(t.entry.driveId);
    const label = drive?.label ?? t.entry.driveId.replace(/^drive-/, '').toUpperCase();
    const segs =
      t.originalParentPath === '/' ? [] : t.originalParentPath.split('/').filter(Boolean);
    return `${label}:\\${segs.join('\\')}`;
  };

  const showInfo = (title: string, message: string) => {
    setDialog({ title, message, buttons: [{ label: 'ОК', onClick: () => setDialog(null) }] });
  };

  const handleSort = (col: SortColumn) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleRestore = (entryArg?: TrashEntry) => {
    const id = entryArg?.entry.id ?? selectedId;
    if (!id) return;
    const res = restoreFromTrash(id);
    setSelectedId(null);
    if (res?.renamedTo) {
      showInfo(
        'Восстановление',
        `Объект с таким именем уже существует.\nВосстановлено как «${res.renamedTo}».`
      );
    }
  };

  const handleDeletePermanently = (entryArg?: TrashEntry) => {
    const item = entryArg ?? items.find((i) => i.entry.id === selectedId);
    if (!item) return;
    setDialog({
      title: 'Подтверждение',
      message: `Удалить «${item.entry.name}» безвозвратно?`,
      buttons: [
        {
          label: 'Да',
          onClick: () => {
            deletePermanently(item.entry.id);
            setSelectedId(null);
            setDialog(null);
          },
        },
        { label: 'Нет', onClick: () => setDialog(null) },
      ],
    });
  };

  const handleEmptyTrash = () => {
    if (items.length === 0) return;
    setDialog({
      title: 'Очистка корзины',
      message: 'Вы действительно хотите уничтожить все объекты в корзине?',
      buttons: [
        {
          label: 'Да',
          onClick: () => {
            emptyTrash();
            setSelectedId(null);
            setDialog(null);
          },
        },
        { label: 'Нет', onClick: () => setDialog(null) },
      ],
    });
  };

  const openItem = (t: TrashEntry) => {
    setSelectedId(t.entry.id);
    showInfo(
      'Свойства',
      `Имя: ${t.entry.name}\nТип: ${t.entry.kind === 'folder' ? 'Папка' : 'Файл'}\nРазмер: ${formatSize(t.totalSize)}\nИсходное расположение: ${formatOrigin(t)}\nУдалён: ${formatDateTime(t.trashedAt)}`
    );
  };

  const buildContextItems = (itemId: string | null): ContextMenuItem[] => {
    if (!itemId) {
      return [
        {
          label: 'Очистить корзину',
          onClick: handleEmptyTrash,
          disabled: items.length === 0,
        },
      ];
    }
    const item = items.find((i) => i.entry.id === itemId);
    if (!item) return [];
    return [
      { label: 'Восстановить', onClick: () => handleRestore(item) },
      { separator: true },
      { label: 'Удалить безвозвратно', onClick: () => handleDeletePermanently(item) },
      { separator: true },
      { label: 'Свойства', onClick: () => openItem(item) },
    ];
  };

  const trashBytes = getTrashBytes();

  return (
    <div className="explorer">
      <div className="explorer-toolbar">
        <button
          className="win95-button small"
          onClick={() => handleRestore()}
          disabled={!selectedId}
        >
          Восстановить
        </button>
        <button
          className="win95-button small"
          onClick={() => handleDeletePermanently()}
          disabled={!selectedId}
        >
          Удалить
        </button>
        <button
          className="win95-button small"
          onClick={handleEmptyTrash}
          disabled={items.length === 0}
        >
          Очистить корзину
        </button>
      </div>

      <div
        className="explorer-list"
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('.explorer-row') || target.closest('.explorer-list-header')) return;
          setSelectedId(null);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          setSelectedId(null);
          setContextMenu({ x: e.clientX, y: e.clientY, itemId: null });
        }}
      >
        <div className="explorer-list-header">
          <button className="explorer-col-btn explorer-col-name" onClick={() => handleSort('name')}>
            Имя{sortBy === 'name' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
          <button className="explorer-col-btn explorer-col-origin" onClick={() => handleSort('origin')}>
            Исходное расположение{sortBy === 'origin' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
          <button className="explorer-col-btn explorer-col-size" onClick={() => handleSort('size')}>
            Размер{sortBy === 'size' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
          <button className="explorer-col-btn explorer-col-date" onClick={() => handleSort('date')}>
            Удалён{sortBy === 'date' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
        </div>

        {items.length === 0 ? (
          <div className="explorer-empty">Корзина пуста</div>
        ) : (
          items.map((t) => {
            const selected = selectedId === t.entry.id;
            return (
              <div
                key={t.entry.id}
                className={`explorer-row${selected ? ' selected' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(t.entry.id);
                }}
                onDoubleClick={() => openItem(t)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedId(t.entry.id);
                  setContextMenu({ x: e.clientX, y: e.clientY, itemId: t.entry.id });
                }}
              >
                <div className="explorer-cell explorer-cell-name">
                  {t.entry.kind === 'folder' ? <FolderIcon /> : <FileIcon />}
                  <span>{t.entry.name}</span>
                </div>
                <div className="explorer-cell explorer-cell-origin" title={formatOrigin(t)}>
                  {formatOrigin(t)}
                </div>
                <div className="explorer-cell explorer-cell-size">
                  {formatSize(t.totalSize)}
                </div>
                <div className="explorer-cell explorer-cell-date">
                  {formatDateTime(t.trashedAt)}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="explorer-statusbar">
        <div className="explorer-status-panel explorer-status-count">
          Объектов: {items.length}
        </div>
        <div className="explorer-status-panel explorer-status-quota">
          <span>
            В корзине: {formatSize(trashBytes)} (место освободится после очистки)
          </span>
        </div>
      </div>

      {dialog && (
        <MessageBox
          title={dialog.title}
          message={dialog.message}
          buttons={dialog.buttons}
          onClose={() => setDialog(null)}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={buildContextItems(contextMenu.itemId)}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
