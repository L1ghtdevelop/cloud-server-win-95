import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { KB, MB } from '../utils/format';
import { useAuth } from './AuthContext';

export const QUOTA_BYTES = 700 * MB;

export interface Drive {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface FsEntry {
  id: string;
  driveId: string;
  kind: 'folder' | 'file';
  name: string;
  parentPath: string;
  sizeBytes?: number;
  mimeType?: string;
  createdAt: number;
  trashed?: boolean;
  trashedRoot?: boolean;
  trashedAt?: number;
}

export interface TrashEntry {
  entry: FsEntry;
  totalSize: number;
  originalParentPath: string;
  trashedAt: number;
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

const initialDrives: Drive[] = [
  { id: 'drive-c', label: 'C', x: 20, y: 20 },
  { id: 'drive-d', label: 'D', x: 20, y: 110 },
  { id: 'drive-e', label: 'E', x: 20, y: 200 },
];

const initialTrashPos = { x: 20, y: 290 };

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

interface PersistedState {
  drives: Drive[];
  trashPos: { x: number; y: number };
  entries: FsEntry[];
}

function freshState(): PersistedState {
  return { drives: initialDrives, trashPos: initialTrashPos, entries: initialEntries };
}

function loadState(storageKey: string): PersistedState {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.drives) && Array.isArray(parsed.entries) && parsed.trashPos) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return freshState();
}

interface FilesystemContextValue {
  drives: Drive[];
  trashPos: { x: number; y: number };
  getDrive: (id: string) => Drive | undefined;
  moveDrive: (id: string, x: number, y: number) => void;
  renameDrive: (id: string, label: string) => void;
  moveTrash: (x: number, y: number) => void;
  list: (driveId: string, path: string) => FsEntry[];
  getUsedBytes: (driveId: string) => number;
  getTrashBytes: () => number;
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
  listTrash: () => TrashEntry[];
  restoreFromTrash: (id: string) => { renamedTo?: string } | null;
  deletePermanently: (id: string) => void;
  emptyTrash: () => void;
}

const Ctx = createContext<FilesystemContextValue | null>(null);

export function FilesystemProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const storageKey = `win95_cloud_fs_${user?.username ?? 'anon'}`;

  const [state, setState] = useState<PersistedState>(() => loadState(storageKey));
  const stateRef = useRef(state);

  const commit = useCallback(
    (updater: (cur: PersistedState) => PersistedState) => {
      const next = updater(stateRef.current);
      stateRef.current = next;
      setState(next);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
    },
    [storageKey]
  );

  const getDrive = useCallback(
    (id: string) => state.drives.find((d) => d.id === id),
    [state.drives]
  );

  const moveDrive = useCallback(
    (id: string, x: number, y: number) => {
      commit((cur) => ({
        ...cur,
        drives: cur.drives.map((d) => (d.id === id ? { ...d, x, y } : d)),
      }));
    },
    [commit]
  );

  const renameDrive = useCallback(
    (id: string, label: string) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      commit((cur) => ({
        ...cur,
        drives: cur.drives.map((d) => (d.id === id ? { ...d, label: trimmed } : d)),
      }));
    },
    [commit]
  );

  const moveTrash = useCallback(
    (x: number, y: number) => {
      commit((cur) => ({ ...cur, trashPos: { x, y } }));
    },
    [commit]
  );

  const list = useCallback(
    (driveId: string, path: string) =>
      state.entries.filter(
        (e) => e.driveId === driveId && e.parentPath === path && !e.trashed
      ),
    [state.entries]
  );

  const getUsedBytes = useCallback(
    (driveId: string) =>
      state.entries.reduce(
        (sum, e) =>
          e.driveId === driveId && e.kind === 'file' ? sum + (e.sizeBytes ?? 0) : sum,
        0
      ),
    [state.entries]
  );

  const getTrashBytes = useCallback(
    () =>
      state.entries.reduce(
        (sum, e) => (e.trashed && e.kind === 'file' ? sum + (e.sizeBytes ?? 0) : sum),
        0
      ),
    [state.entries]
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
      commit((cur) => ({ ...cur, entries: [...cur.entries, entry] }));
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
      const cur = stateRef.current;
      const used = cur.entries.reduce(
        (sum, e) =>
          e.driveId === driveId && e.kind === 'file' ? sum + (e.sizeBytes ?? 0) : sum,
        0
      );
      if (used + sizeBytes > QUOTA_BYTES) return null;

      const siblings = cur.entries.filter(
        (e) => e.driveId === driveId && e.parentPath === parentPath && !e.trashed
      );
      const finalName = uniqueName(
        name,
        new Set(siblings.map((s) => s.name.toLowerCase()))
      );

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
      commit((c) => ({ ...c, entries: [...c.entries, entry] }));
      return entry;
    },
    [commit]
  );

  const renameEntry = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      commit((cur) => {
        const target = cur.entries.find((e) => e.id === id);
        if (!target || target.trashed) return cur;

        const oldPath = joinPath(target.parentPath, target.name);
        const newPath = joinPath(target.parentPath, trimmed);

        const entries = cur.entries.map((e) => {
          if (e.id === target.id) return { ...e, name: trimmed };
          if (
            target.kind === 'folder' &&
            e.driveId === target.driveId &&
            !e.trashed &&
            (e.parentPath === oldPath || e.parentPath.startsWith(oldPath + '/'))
          ) {
            return {
              ...e,
              parentPath: newPath + e.parentPath.slice(oldPath.length),
            };
          }
          return e;
        });
        return { ...cur, entries };
      });
    },
    [commit]
  );

  const deleteEntry = useCallback(
    (id: string) => {
      commit((cur) => {
        const target = cur.entries.find((e) => e.id === id);
        if (!target || target.trashed) return cur;

        const now = Date.now();
        const oldPath = joinPath(target.parentPath, target.name);

        const entries = cur.entries.map((e) => {
          if (e.id === target.id) {
            return { ...e, trashed: true, trashedRoot: true, trashedAt: now };
          }
          if (
            target.kind === 'folder' &&
            e.driveId === target.driveId &&
            !e.trashed &&
            (e.parentPath === oldPath || e.parentPath.startsWith(oldPath + '/'))
          ) {
            return { ...e, trashed: true, trashedRoot: false, trashedAt: now };
          }
          return e;
        });
        return { ...cur, entries };
      });
    },
    [commit]
  );

  const listTrash = useCallback((): TrashEntry[] => {
    const entries = state.entries;
    const roots = entries.filter((e) => e.trashed && e.trashedRoot);
    return roots.map((root) => {
      if (root.kind === 'file') {
        return {
          entry: root,
          totalSize: root.sizeBytes ?? 0,
          originalParentPath: root.parentPath,
          trashedAt: root.trashedAt ?? Date.now(),
        };
      }
      const folderPath = joinPath(root.parentPath, root.name);
      const totalSize = entries.reduce((sum, e) => {
        if (
          e.trashed &&
          e.driveId === root.driveId &&
          e.kind === 'file' &&
          (e.parentPath === folderPath || e.parentPath.startsWith(folderPath + '/'))
        ) {
          return sum + (e.sizeBytes ?? 0);
        }
        return sum;
      }, 0);
      return {
        entry: root,
        totalSize,
        originalParentPath: root.parentPath,
        trashedAt: root.trashedAt ?? Date.now(),
      };
    });
  }, [state.entries]);

  const restoreFromTrash = useCallback(
    (id: string): { renamedTo?: string } | null => {
      const cur = stateRef.current;
      const root = cur.entries.find((e) => e.id === id);
      if (!root || !root.trashed || !root.trashedRoot) return null;

      const activeSiblings = cur.entries.filter(
        (e) =>
          e.driveId === root.driveId &&
          e.parentPath === root.parentPath &&
          !e.trashed
      );
      const activeNames = new Set(activeSiblings.map((s) => s.name.toLowerCase()));
      const finalName = uniqueName(root.name, activeNames);
      const renamed = finalName !== root.name;

      const oldPath = joinPath(root.parentPath, root.name);
      const newPath = joinPath(root.parentPath, finalName);

      const entries = cur.entries.map((e) => {
        if (e.id === root.id) {
          return {
            ...e,
            name: finalName,
            trashed: undefined,
            trashedRoot: undefined,
            trashedAt: undefined,
          };
        }
        if (
          e.trashed &&
          e.driveId === root.driveId &&
          (e.parentPath === oldPath || e.parentPath.startsWith(oldPath + '/'))
        ) {
          const updatedParent = renamed
            ? newPath + e.parentPath.slice(oldPath.length)
            : e.parentPath;
          return {
            ...e,
            parentPath: updatedParent,
            trashed: undefined,
            trashedRoot: undefined,
            trashedAt: undefined,
          };
        }
        return e;
      });

      commit(() => ({ ...cur, entries }));
      return { renamedTo: renamed ? finalName : undefined };
    },
    [commit]
  );

  const deletePermanently = useCallback(
    (id: string) => {
      commit((cur) => {
        const root = cur.entries.find((e) => e.id === id);
        if (!root || !root.trashed || !root.trashedRoot) return cur;
        const oldPath = joinPath(root.parentPath, root.name);
        const entries = cur.entries.filter((e) => {
          if (!e.trashed || e.driveId !== root.driveId) return true;
          if (e.id === root.id) return false;
          if (e.parentPath === oldPath || e.parentPath.startsWith(oldPath + '/')) return false;
          return true;
        });
        return { ...cur, entries };
      });
    },
    [commit]
  );

  const emptyTrash = useCallback(() => {
    commit((cur) => ({
      ...cur,
      entries: cur.entries.filter((e) => !e.trashed),
    }));
  }, [commit]);

  const value = useMemo(
    () => ({
      drives: state.drives,
      trashPos: state.trashPos,
      getDrive,
      moveDrive,
      renameDrive,
      moveTrash,
      list,
      getUsedBytes,
      getTrashBytes,
      createFolder,
      addFile,
      renameEntry,
      deleteEntry,
      listTrash,
      restoreFromTrash,
      deletePermanently,
      emptyTrash,
    }),
    [
      state.drives,
      state.trashPos,
      getDrive,
      moveDrive,
      renameDrive,
      moveTrash,
      list,
      getUsedBytes,
      getTrashBytes,
      createFolder,
      addFile,
      renameEntry,
      deleteEntry,
      listTrash,
      restoreFromTrash,
      deletePermanently,
      emptyTrash,
    ]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useFilesystem() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useFilesystem must be inside FilesystemProvider');
  return ctx;
}
