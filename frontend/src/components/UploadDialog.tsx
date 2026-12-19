import { useCallback, useRef, useState } from 'react';
import { QUOTA_BYTES, uniqueName, useFilesystem } from '../context/FilesystemContext';
import { formatSize, MB } from '../utils/format';

interface Props {
  driveId: string;
  parentPath: string;
  onClose: () => void;
}

interface PendingItem {
  id: string;
  file: File;
  name: string;
  size: number;
  mimeType: string;
  status: 'ready' | 'skip' | 'uploading' | 'done' | 'error';
  progress: number;
  note?: string;
}

let uploadSeq = 0;
const nextUploadId = () => `up_${++uploadSeq}`;
const sleep = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

export function UploadDialog({ driveId, parentPath, onClose }: Props) {
  const { list, getUsedBytes, addFile } = useFilesystem();
  const [pending, setPending] = useState<PendingItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(false);

  const usedBytes = getUsedBytes(driveId);
  const freeBytes = Math.max(0, QUOTA_BYTES - usedBytes);
  const driveLabel = driveId.replace(/^drive-/, '').toUpperCase();
  const pathLabel =
    parentPath === '/'
      ? `${driveLabel}:\\`
      : `${driveLabel}:\\${parentPath.split('/').filter(Boolean).join('\\')}`;

  const addFiles = useCallback(
    (files: File[]) => {
      if (files.length === 0) return;
      setPending((prev) => {
        let reserved = prev
          .filter((p) => p.status === 'ready' || p.status === 'uploading')
          .reduce((s, p) => s + p.size, 0);
        const names = new Set<string>();
        for (const e of list(driveId, parentPath)) names.add(e.name.toLowerCase());
        for (const p of prev) {
          if (p.status !== 'skip' && p.status !== 'error') names.add(p.name.toLowerCase());
        }
        const added: PendingItem[] = [];
        for (const f of files) {
          const fits = usedBytes + reserved + f.size <= QUOTA_BYTES;
          let name = f.name;
          if (fits) {
            name = uniqueName(f.name, names);
            names.add(name.toLowerCase());
            reserved += f.size;
          }
          added.push({
            id: nextUploadId(),
            file: f,
            name,
            size: f.size,
            mimeType: f.type || 'application/octet-stream',
            status: fits ? 'ready' : 'skip',
            progress: 0,
            note: fits ? undefined : 'Недостаточно места',
          });
        }
        return [...prev, ...added];
      });
    },
    [driveId, parentPath, list, usedBytes]
  );

  const startUpload = useCallback(async () => {
    if (uploading) return;
    const queue = pending.filter((p) => p.status === 'ready');
    if (queue.length === 0) return;
    cancelRef.current = false;
    setUploading(true);

    for (const item of queue) {
      if (cancelRef.current) break;
      setPending((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, status: 'uploading', progress: 0 } : p))
      );
      const duration = Math.min(1800, Math.max(350, 220 + (item.size / MB) * 60));
      const steps = Math.max(4, Math.ceil(duration / 40));
      for (let i = 1; i <= steps; i++) {
        if (cancelRef.current) break;
        await sleep(40);
        setPending((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, progress: Math.round((i / steps) * 100) } : p
          )
        );
      }
      if (cancelRef.current) {
        setPending((prev) =>
          prev.map((p) =>
            p.id === item.id ? { ...p, status: 'ready', progress: 0 } : p
          )
        );
        break;
      }
      const created = addFile(driveId, parentPath, item.name, item.size, item.mimeType);
      setPending((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? {
                ...p,
                status: created ? 'done' : 'error',
                progress: 100,
                note: created ? undefined : 'Недостаточно места',
              }
            : p
        )
      );
    }

    setUploading(false);
  }, [uploading, pending, addFile, driveId, parentPath]);

  const handleCancelOrClose = () => {
    if (uploading) {
      cancelRef.current = true;
      return;
    }
    onClose();
  };

  const handleClear = () => {
    if (uploading) return;
    setPending([]);
  };

  const totalUploadable = pending
    .filter((p) => p.status !== 'skip')
    .reduce((s, p) => s + p.size, 0);
  const doneSize = pending.reduce((s, p) => {
    if (p.status === 'done') return s + p.size;
    if (p.status === 'uploading') return s + p.size * (p.progress / 100);
    return s;
  }, 0);
  const overallPercent =
    totalUploadable > 0 ? Math.min(100, Math.round((doneSize / totalUploadable) * 100)) : 0;
  const hasReady = pending.some((p) => p.status === 'ready');

  return (
    <div className="win95-modal-overlay">
      <div className="win95-window win95-dialog upload-dialog">
        <div className="win95-titlebar active">
          <span className="win95-titlebar-icon">💾</span>
          <span className="win95-titlebar-text">Загрузка файлов — {pathLabel}</span>
          <div className="win95-titlebar-buttons">
            <button className="win95-titlebar-btn" aria-label="Закрыть" onClick={handleCancelOrClose}>
              ✕
            </button>
          </div>
        </div>

        <div className="upload-dialog-body">
          <div
            className={`upload-dropzone${dragOver ? ' dragover' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (uploading) return;
              addFiles(Array.from(e.dataTransfer.files));
            }}
          >
            <div>Перетащите файлы сюда</div>
            <div className="upload-dropzone-hint">или нажмите «Выбрать файлы»</div>
            <div className="upload-dropzone-hint">Свободно: {formatSize(freeBytes)}</div>
          </div>

          <div className="upload-list">
            {pending.length === 0 ? (
              <div className="upload-empty">Файлы не выбраны</div>
            ) : (
              pending.map((p) => (
                <div key={p.id} className="upload-item">
                  <span className="upload-item-name" title={p.name}>
                    {p.name}
                  </span>
                  <span className="upload-item-size">{formatSize(p.size)}</span>
                  <span className={`upload-item-status ${p.status}`}>
                    {p.status === 'ready' && 'Готов'}
                    {p.status === 'skip' && (p.note ?? 'Не влезет')}
                    {p.status === 'uploading' && `${p.progress}%`}
                    {p.status === 'done' && 'Загружен'}
                    {p.status === 'error' && 'Ошибка'}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="upload-overall">
            <div className="win95-progress">
              <div className="win95-progress-fill" style={{ width: `${overallPercent}%` }} />
            </div>
            <span>{overallPercent}%</span>
          </div>
        </div>

        <div className="upload-dialog-buttons">
          <div>
            <input
              ref={inputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) addFiles(Array.from(e.target.files));
                e.target.value = '';
              }}
            />
            <button
              className="win95-button"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              Выбрать файлы
            </button>
            <button
              className="win95-button"
              style={{ marginLeft: 6 }}
              onClick={handleClear}
              disabled={uploading || pending.length === 0}
            >
              Очистить
            </button>
          </div>
          <div className="right">
            <button
              className="win95-button"
              onClick={startUpload}
              disabled={uploading || !hasReady}
            >
              Загрузить
            </button>
            <button className="win95-button" onClick={handleCancelOrClose}>
              {uploading ? 'Отмена' : 'Закрыть'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
