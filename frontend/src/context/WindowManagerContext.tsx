import React, { createContext, useCallback, useContext, useState } from 'react';
import { WindowContent, WindowState } from '../types/window';

const TASKBAR_HEIGHT = 28;
let topZ = 10;

const newId = () => 'w_' + Math.random().toString(36).slice(2, 9);

export interface OpenWindowOptions {
  id?: string;
  title: string;
  icon: string;
  content: WindowContent;
  width?: number;
  height?: number;
  x?: number;
  y?: number;
}

interface WindowManagerContextValue {
  windows: WindowState[];
  openWindow: (opts: OpenWindowOptions) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
  moveWindow: (id: string, x: number, y: number) => void;
  resizeWindow: (id: string, x: number, y: number, width: number, height: number) => void;
  setWindowTitle: (id: string, title: string) => void;
}

const Ctx = createContext<WindowManagerContextValue | null>(null);

export function WindowManagerProvider({ children }: { children: React.ReactNode }) {
  const [windows, setWindows] = useState<WindowState[]>([]);

  const openWindow = useCallback((opts: OpenWindowOptions) => {
    setWindows((prev) => {
      if (opts.id) {
        const existing = prev.find((w) => w.id === opts.id);
        if (existing) {
          return prev.map((w) =>
            w.id === opts.id ? { ...w, zIndex: ++topZ, minimized: false } : w
          );
        }
      }
      const id = opts.id ?? newId();
      const width = opts.width ?? 520;
      const height = opts.height ?? 380;
      const x = opts.x ?? 100 + prev.length * 28;
      const y = opts.y ?? 60 + prev.length * 28;
      const w: WindowState = {
        id,
        title: opts.title,
        icon: opts.icon,
        content: opts.content,
        x,
        y,
        width,
        height,
        zIndex: ++topZ,
        minimized: false,
        maximized: false,
      };
      return [...prev, w];
    });
  }, []);

  const closeWindow = useCallback((id: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  }, []);

  const focusWindow = useCallback((id: string) => {
    setWindows((prev) => {
      const target = prev.find((w) => w.id === id);
      if (!target) return prev;
      if (target.zIndex === topZ && !target.minimized) return prev;
      return prev.map((w) =>
        w.id === id ? { ...w, zIndex: ++topZ, minimized: false } : w
      );
    });
  }, []);

  const minimizeWindow = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, minimized: true } : w))
    );
  }, []);

  const toggleMaximize = useCallback((id: string) => {
    setWindows((prev) =>
      prev.map((w) => {
        if (w.id !== id) return w;
        if (w.maximized) {
          const b = w.prevBounds!;
          return {
            ...w,
            x: b.x,
            y: b.y,
            width: b.width,
            height: b.height,
            maximized: false,
            prevBounds: undefined,
          };
        }
        return {
          ...w,
          prevBounds: { x: w.x, y: w.y, width: w.width, height: w.height },
          x: 0,
          y: 0,
          width: window.innerWidth,
          height: window.innerHeight - TASKBAR_HEIGHT,
          maximized: true,
        };
      })
    );
  }, []);

  const moveWindow = useCallback((id: string, x: number, y: number) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }, []);

  const resizeWindow = useCallback(
    (id: string, x: number, y: number, width: number, height: number) => {
      setWindows((prev) =>
        prev.map((w) =>
          w.id === id ? { ...w, x, y, width, height, maximized: false, prevBounds: undefined } : w
        )
      );
    },
    []
  );

  const setWindowTitle = useCallback((id: string, title: string) => {
    setWindows((prev) =>
      prev.map((w) => (w.id === id && w.title !== title ? { ...w, title } : w))
    );
  }, []);

  return (
    <Ctx.Provider
      value={{
        windows,
        openWindow,
        closeWindow,
        focusWindow,
        minimizeWindow,
        toggleMaximize,
        moveWindow,
        resizeWindow,
        setWindowTitle,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useWindows() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useWindows must be inside WindowManagerProvider');
  return ctx;
}
