import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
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

export function uniqueName(desired: string, existingLower: Set<string>): string {
  if (!existingLower.has(desired.toLowerCase())) return desired;
  const dot = desired.lastIndexOf('.');
  const stem = dot > 0 ? desired.slice(0, dot) : desired;
  const ext = dot > 0 ? desired.slice(dot) : '';
  let n = 1;
  while (true) {
    const candidate = `${stem} (${n})${ext}`;
    if (!existingLower.has(candidate.toLowerCase())) return candidate;
    n += 1;
  }
}

let seq = 0;
const nextId = () => `fs_${++seq}`;

const NOW = Date.now();
const DAY = 86_400_000;

const initialEntries: FsEntry[] = [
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

  { id: nextId(), driveId: 'drive-d', kind: 'folder', name: 'Музыка', parentPath: '/', createdAt: NOW - 14 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'track01.mp3', parentPath: '/Музыка', sizeBytes: Math.round(6.2 * MB), mimeType: 'audio/mpeg', createdAt: NOW - 13 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'track02.mp3', parentPath: '/Музыка', sizeBytes: Math.round(5.1 * MB), mimeType: 'audio/mpeg', createdAt: NOW - 12 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'folder', name: 'Видео', parentPath: '/', createdAt: NOW - 9 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'clip.mp4', parentPath: '/Видео', sizeBytes: 100 * MB, mimeType: 'video/mp4', createdAt: NOW - 8 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'game.iso', parentPath: '/', sizeBytes: 512 * MB, mimeType: 'application/x-iso9660-image', createdAt: NOW - 6 * DAY },
  { id: nextId(), driveId: 'drive-d', kind: 'file', name: 'архив.zip', parentPath: '/', sizeBytes: 60 * MB, mimeType: 'application/zip', createdAt: NOW - 4 * DAY },
];

interface FilesystemContextValue {
  list: (driveId: string, path: string) => FsEntry[];
  getUsedBytes: (driveId: string) => number;
  createFolder: (driveId: string, parentPath: string, name: string) => FsEntry;
  addFile: (
    driveId: string,
    parentPath: string,
    name: string,
    sizeBytes: number,
    mimeType: string
  ) => FsEntry | null;
  renameEntry: (id: string, name: string) => void;
  deleteEntry: (id: string) => void;
}

const Ctx = createContext<FilesystemContextValue | null>(null);

export function FilesystemProvider({ children }: { children: React.ReactNode }) {
  const [entries, setEntriesState] = useState<FsEntry[]>(initialEntries);
  const entriesRef = useRef<FsEntry[]>(initialEntries);

  const commit = useCallback((next: FsEntry[]) => {
    entriesRef.current = next;
    setEntriesState(next);
  }, []);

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

  const createFolder = useCallback(
    (driveId: string, parentPath: string, name: string) => {
      const entry: FsEntry = {
        id: nextId(),
        driveId,
        kind: 'folder',
        name,
        parentPath,
        createdAt: Date.now(),
      };
      commit([...entriesRef.current, entry]);
      return entry;
    },
    [commit]
  );

  const addFile = useCallback(
    (
      driveId: string,
      parentPath: string,
      name: string,
      sizeBytes: number,
      mimeType: string
    ): FsEntry | null => {
      const cur = entriesRef.current;
      const used = cur.reduce(
        (sum, e) =>
          e.driveId === driveId && e.kind === 'file' ? sum + (e.sizeBytes ?? 0) : sum,
        0
      );
      if (used + sizeBytes > QUOTA_BYTES) return null;

      const siblings = cur.filter((e) => e.driveId === driveId && e.parentPath === parentPath);
      const finalName = uniqueName(name, new Set(siblings.map((s) => s.name.toLowerCase())));

      const entry: FsEntry = {
        id: nextId(),
        driveId,
        kind: 'file',
        name: finalName,
        parentPath,
        sizeBytes,
        mimeType,
        createdAt: Date.now(),
      };
      commit([...cur, entry]);
      return entry;
    },
    [commit]
  );

  const renameEntry = useCallback(
    (id: string, name: string) => {
      commit(entriesRef.current.map((e) => (e.id === id ? { ...e, name } : e)));
    },
    [commit]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      const cur = entriesRef.current;
      const target = cur.find((e) => e.id === id);
      if (!target) return;
      if (target.kind === 'file') {
        commit(cur.filter((e) => e.id !== id));
        return;
      }
      const folderPath = joinPath(target.parentPath, target.name);
      commit(
        cur.filter((e) => {
          if (e.driveId !== target.driveId) return true;
          if (e.id === target.id) return false;
          if (e.parentPath === folderPath) return false;
          if (e.parentPath.startsWith(folderPath + '/')) return false;
          return true;
        })
      );
    },
    [commit]
  );

  const value = useMemo(
    () => ({ list, getUsedBytes, createFolder, addFile, renameEntry, deleteEntry }),
    [list, getUsedBytes, createFolder, addFile, renameEntry, deleteEntry]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFilesystem() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFilesystem must be inside FilesystemProvider');
  return ctx;
}
