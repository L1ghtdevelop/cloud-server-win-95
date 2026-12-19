import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { KB, MB } from '../utils/format';

export const QUOTA_BYTES = 700 * MB;

export interface FsEntry {
  id: string;
  driveId: string;
  kind: 'folder' | 'file';
  name: string;
  parentPath: string;
  sizeBytes?: number;
  mimeType?: string;
  createdAt: number;
}

export function joinPath(parentPath: string, name: string): string {
  return parentPath === '/' ? `/${name}` : `${parentPath}/${name}`;
}

export function parentOf(path: string): string | null {
  if (path === '/') return null;
  const idx = path.lastIndexOf('/');
  return idx <= 0 ? '/' : path.slice(0, idx);
}

let seq = 0;
const nextId = () => `fs_${++seq}`;

const NOW = Date.now();
const DAY = 86_400_000;

const initialEntries: FsEntry[] = [
  // ===== Диск C (~126 МБ) =====
  { id: nextId(), driveId: 'drive-c', kind: 'folder', name: 'Документы', parentPath: '/', createdAt: NOW - 12 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'отчёт.txt', parentPath: '/Документы', sizeBytes: 12 * KB, mimeType: 'text/plain', createdAt: NOW - 10 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'заметки.txt', parentPath: '/Документы', sizeBytes: 4 * KB, mimeType: 'text/plain', createdAt: NOW - 9 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'folder', name: 'Диплом', parentPath: '/Документы', createdAt: NOW - 8 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'диплом.docx', parentPath: '/Документы/Диплом', sizeBytes: 2 * MB, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', createdAt: NOW - 7 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'folder', name: 'Фото', parentPath: '/', createdAt: NOW - 11 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'отпуск.jpg', parentPath: '/Фото', sizeBytes: Math.round(3.4 * MB), mimeType: 'image/jpeg', createdAt: NOW - 6 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'кот.png', parentPath: '/Фото', sizeBytes: 420 * KB, mimeType: 'image/png', createdAt: NOW - 5 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'readme.txt', parentPath: '/', sizeBytes: 2 * KB, mimeType: 'text/plain', createdAt: NOW - 4 * DAY },
  { id: nextId(), driveId: 'drive-c', kind: 'file', name: 'backup.zip', parentPath: '/', sizeBytes: 120 * MB, mimeType: 'application/zip', createdAt: NOW - 3 * DAY },

  // ===== Диск D (~683 МБ, почти полный — ~98%) =====
  { id: nextId(), driveId: 'drive-d', kind: 'folder', name: 'Музыка', parentPath: '/', createdAt: NOW - 14 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'track01.mp3', parentPath: '/Музыка', sizeBytes: Math.round(6.2 * MB), mimeType: 'audio/mpeg', createdAt: NOW - 13 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'track02.mp3', parentPath: '/Музыка', sizeBytes: Math.round(5.1 * MB), mimeType: 'audio/mpeg', createdAt: NOW - 12 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'folder', name: 'Видео', parentPath: '/', createdAt: NOW - 9 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'clip.mp4', parentPath: '/Видео', sizeBytes: 100 * MB, mimeType: 'video/mp4', createdAt: NOW - 8 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'game.iso', parentPath: '/', sizeBytes: 512 * MB, mimeType: 'application/x-iso9660-image', createdAt: NOW - 6 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'архив.zip', parentPath: '/', sizeBytes: 60 * MB, mimeType: 'application/zip', createdAt: NOW - 4 * DAY },
  // ===== Диск E — пустой =====
];

interface FilesystemContextValue {
  list: (driveId: string, path: string) => FsEntry[];
  getUsedBytes: (driveId: string) => number;
  createFolder: (driveId: string, parentPath: string, name: string) => FsEntry;
  renameEntry: (id: string, name: string) => void;
  deleteEntry: (id: string) => void;
}

const Ctx = createContext<FilesystemContextValue | null>(null);

export function FilesystemProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntries] = useState<FsEntry[]>(initialEntries);

  const list = useCallback(
    (driveId: string, path: string) =>
      entries.filter((e) => e.driveId === driveId && e.parentPath === path),
    [entries]
  );

  const getUsedBytes = useCallback(
    (driveId: string) =>
      entries.reduce(
        (sum, e) => (e.driveId === driveId && e.kind === 'file' ? sum + (e.sizeBytes ?? 0) : sum),
        0
      ),
    [entries]
  );

  const createFolder = useCallback((driveId: string, parentPath: string, name: string) => {
    const entry: FsEntry = {
      id: nextId(),
      driveId,
      kind: 'folder',
      name,
      parentPath,
      createdAt: Date.now(),
    };
    setEntries((prev) => [...prev, entry]);
    return entry;
  }, []);

  const renameEntry = useCallback((id: string, name: string) => {
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, name } : e)));
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setEntries((prev) => {
      const target = prev.find((e) => e.id === id);
      if (!target) return prev;
      if (target.kind === 'file') return prev.filter((e) => e.id !== id);

      const folderPath = joinPath(target.parentPath, target.name);
      return prev.filter((e) => {
        if (e.driveId !== target.driveId) return true;
        if (e.id === target.id) return false;
        if (e.parentPath === folderPath) return false;
        if (e.parentPath.startsWith(folderPath + '/')) return false;
        return true;
      });
    });
  }, []);

  const value = useMemo(
    () => ({ list, getUsedBytes, createFolder, renameEntry, deleteEntry }),
    [list, getUsedBytes, createFolder, renameEntry, deleteEntry]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFilesystem() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFilesystem must be inside FilesystemProvider');
  return ctx;
}
