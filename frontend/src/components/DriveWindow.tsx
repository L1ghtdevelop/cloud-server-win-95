import { useEffect, useMemo, useState } from 'react';
import { useWindows } from '../context/WindowManagerContext';
import {
  FsEntry,
  joinPath,
  parentOf,
  QUOTA_BYTES,
  useFilesystem,
} from '../context/FilesystemContext';
import { MessageBox } from './MessageBox';
import { UploadDialog } from './UploadDialog';
import { ContextMenu, ContextMenuItem } from './ContextMenu';
import { FileIcon, FolderIcon } from './icons';
import { formatDateTime, formatSize } from '../utils/format';

interface DriveWindowProps {
  windowId: string;
  driveId: string;
}

interface DialogState {
  title: string;
  message: string;
  buttons: { label: string; onClick: () => void }[];
}

type SortColumn = 'name' | 'size' | 'type' | 'date';

function fileTypeLabel(item: FsEntry): string {
  if (item.kind === 'folder') return 'Папка';
  const ext = item.name.toLowerCase().split('.').pop() ?? '';
  switch (ext) {
    case 'txt': return 'Текстовый документ';
    case 'doc':
    case 'docx': return 'Документ Word';
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif': return 'Изображение';
    case 'zip':
    case 'rar':
    case '7z': return 'Архив';
    case 'iso': return 'Образ диска';
    case 'mp3': return 'Аудио';
    case 'mp4': return 'Видео';
    default: return 'Файл';
  }
}

export function DriveWindow({ windowId, driveId }: DriveWindowProps) {
  const { setWindowTitle } = useWindows();
  const { getDrive, list, getUsedBytes, createFolder, renameEntry, deleteEntry } =
    useFilesystem();

  const [path, setPath] = useState('/');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [sortBy, setSortBy] = useState<SortColumn>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; itemId: string | null } | null>(null);

  const drive = getDrive(driveId);
  const driveLabel = drive?.label ?? driveId.replace(/^drive-/, '').toUpperCase();

  useEffect(() => {
    const segs = path === '/' ? [] : path.split('/').filter(Boolean);
    setWindowTitle(windowId, `${driveLabel}:\\${segs.join('\\')}`);
  }, [path, driveLabel, setWindowTitle, windowId]);

  const items = useMemo(() => {
    const arr = [...list(driveId, path)];
    arr.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
      let cmp = 0;
      switch (sortBy) {
        case 'name':
          cmp = a.name.localeCompare(b.name, 'ru', { sensitivity: 'base' });
          break;
        case 'size':
          cmp = (a.sizeBytes ?? 0) - (b.sizeBytes ?? 0);
          break;
        case 'type':
          cmp = fileTypeLabel(a).localeCompare(fileTypeLabel(b), 'ru');
          break;
        case 'date':
          cmp = a.createdAt - b.createdAt;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [list, driveId, path, sortBy, sortDir]);

  const usedBytes = getUsedBytes(driveId);
  const percent = Math.min(100, (usedBytes / QUOTA_BYTES) * 100);

  const crumbs = useMemo(() => {
    const result: { label: string; path: string }[] = [{ label: `${driveLabel}:`, path: '/' }];
    if (path !== '/') {
      let acc = '';
      for (const seg of path.split('/').filter(Boolean)) {
        acc += '/' + seg;
        result.push({ label: seg, path: acc });
      }
    }
    return result;
  }, [path, driveLabel]);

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

  const navigateTo = (newPath: string) => {
    setPath(newPath);
    setSelectedId(null);
    setUploadOpen(false);
    setContextMenu(null);
  };

  const goUp = () => {
    const parent = parentOf(path);
    if (parent !== null) navigateTo(parent);
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingValue('');
  };

  const commitRename = () => {
    if (editingId === null) return;
    const id = editingId;
    const name = editingValue.trim();

    if (!name) {
      cancelRename();
      return;
    }
    if (name.includes('/') || name.includes('\\')) {
      cancelRename();
      showInfo('Ошибка', 'Имя не должно содержать символов / и \\.');
      return;
    }
    const siblings = list(driveId, path);
    const duplicate = siblings.some(
      (e) => e.id !== id && e.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) {
      cancelRename();
      showInfo('Ошибка', 'Объект с таким именем уже существует.');
      return;
    }
    cancelRename();
    renameEntry(id, name);
  };

  const startRename = (item: FsEntry) => {
    setSelectedId(item.id);
    setEditingId(item.id);
    setEditingValue(item.name);
  };

  const handleNewFolder = () => {
    const siblings = list(driveId, path);
    const names = new Set(siblings.map((s) => s.name.toLowerCase()));
    let name = 'Новая папка';
    let n = 2;
    while (names.has(name.toLowerCase())) {
      name = `Новая папка (${n})`;
      n += 1;
    }
    const created = createFolder(driveId, path, name);
    setSelectedId(created.id);
    setEditingId(created.id);
    setEditingValue(created.name);
  };

  const handleRenameClick = () => {
    const item = items.find((i) => i.id === selectedId);
    if (item) startRename(item);
  };

  const handleDelete = (itemArg?: FsEntry) => {
    const item = itemArg ?? items.find((i) => i.id === selectedId);
    if (!item) return;
    setDialog({
      title: 'Подтверждение',
      message: `Переместить «${item.name}» в корзину?`,
      buttons: [
        {
          label: 'Да',
          onClick: () => {
            deleteEntry(item.id);
            setSelectedId(null);
            setDialog(null);
          },
        },
        { label: 'Нет', onClick: () => setDialog(null) },
      ],
    });
  };

  const handleUploadClick = () => {
    setUploadOpen(true);
  };

  const openItem = (item: FsEntry) => {
    if (editingId === item.id) return;
    if (item.kind === 'folder') {
      navigateTo(joinPath(path, item.name));
    } else {
      showInfo(
        'Свойства',
        `Имя: ${item.name}\nРазмер: ${formatSize(item.sizeBytes ?? 0)}\nТип: ${fileTypeLabel(item)}\nИзменён: ${formatDateTime(item.createdAt)}`
      );
    }
  };

  const buildContextItems = (itemId: string | null): ContextMenuItem[] => {
    if (!itemId) {
      return [
        { label: 'Создать папку', onClick: handleNewFolder },
        { label: 'Загрузить файлы...', onClick: handleUploadClick },
      ];
    }
    const item = items.find((i) => i.id === itemId);
    if (!item) return [];
    if (item.kind === 'folder') {
      return [
        { label: 'Открыть', onClick: () => openItem(item) },
        { label: 'Переименовать', onClick: () => startRename(item) },
        { separator: true },
        { label: 'Удалить', onClick: () => handleDelete(item) },
      ];
    }
    return [
      { label: 'Свойства', onClick: () => openItem(item) },
      { label: 'Переименовать', onClick: () => startRename(item) },
      { separator: true },
      { label: 'Удалить', onClick: () => handleDelete(item) },
    ];
  };

  return (
    <div className="explorer">
      <div className="explorer-toolbar">
        <button className="win95-button small" onClick={goUp} disabled={path === '/'}>
          Вверх
        </button>
        <button className="win95-button small" onClick={handleNewFolder}>
          Новая папка
        </button>
        <button className="win95-button small" onClick={handleUploadClick}>
          Загрузить
        </button>
        <button
          className="win95-button small"
          onClick={handleRenameClick}
          disabled={!selectedId || editingId !== null}
        >
          Переименовать
        </button>
        <button
          className="win95-button small"
          onClick={() => handleDelete()}
          disabled={!selectedId || editingId !== null}
        >
          Удалить
        </button>
      </div>

      <div className="explorer-pathbar">
        <div className="explorer-path">
          {crumbs.map((crumb, idx) => (
            <span key={crumb.path} style={{ display: 'inline-flex', alignItems: 'center' }}>
              {idx > 0 && <span className="crumb-sep">\</span>}
              <span className="crumb" onClick={() => navigateTo(crumb.path)}>
                {crumb.label}
              </span>
            </span>
          ))}
        </div>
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
          <button className="explorer-col-btn explorer-col-size" onClick={() => handleSort('size')}>
            Размер{sortBy === 'size' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
          <button className="explorer-col-btn explorer-col-type" onClick={() => handleSort('type')}>
            Тип{sortBy === 'type' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
          <button className="explorer-col-btn explorer-col-date" onClick={() => handleSort('date')}>
            Изменён{sortBy === 'date' ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ''}
          </button>
        </div>

        {items.length === 0 ? (
          <div className="explorer-empty">Папка пуста</div>
        ) : (
          items.map((item) => {
            const selected = selectedId === item.id;
            const editing = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`explorer-row${selected ? ' selected' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!editing) setSelectedId(item.id);
                }}
                onDoubleClick={() => openItem(item)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSelectedId(item.id);
                  setContextMenu({ x: e.clientX, y: e.clientY, itemId: item.id });
                }}
              >
                <div className="explorer-cell explorer-cell-name">
                  {item.kind === 'folder' ? <FolderIcon /> : <FileIcon />}
                  {editing ? (
                    <input
                      className="explorer-rename-input"
                      value={editingValue}
                      autoFocus
                      onChange={(e) => setEditingValue(e.target.value)}
                      onFocus={(e) => e.currentTarget.select()}
                      onBlur={commitRename}
                      onDoubleClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename();
                        if (e.key === 'Escape') cancelRename();
                      }}
                    />
                  ) : (
                    <span>{item.name}</span>
                  )}
                </div>
                <div className="explorer-cell explorer-cell-size">
                  {item.kind === 'file' ? formatSize(item.sizeBytes ?? 0) : ''}
                </div>
                <div className="explorer-cell explorer-cell-type">{fileTypeLabel(item)}</div>
                <div className="explorer-cell explorer-cell-date">{formatDateTime(item.createdAt)}</div>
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
          <div className="win95-progress">
            <div className="win95-progress-fill" style={{ width: `${percent}%` }} />
          </div>
          <span>
            {formatSize(usedBytes)} из {formatSize(QUOTA_BYTES)} ({Math.round(percent)}%)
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

      {uploadOpen && (
        <UploadDialog
          driveId={driveId}
          parentPath={path}
          onClose={() => setUploadOpen(false)}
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
