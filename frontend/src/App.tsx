import { useEffect, useState } from 'react';
import { Desktop } from './components/Desktop';
import { Taskbar } from './components/Taskbar';
import { Window } from './components/Window';
import { DriveWindow } from './components/DriveWindow';
import { TrashWindow } from './components/TrashWindow';
import { LoginScreen } from './components/LoginScreen';
import { BootScreen } from './components/BootScreen';
import { WindowManagerProvider, useWindows } from './context/WindowManagerContext';
import { FilesystemProvider } from './context/FilesystemContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WindowState } from './types/window';

const BOOT_MS = 1200;

function renderWindowContent(w: WindowState) {
  switch (w.content.kind) {
    case 'drive':
      return <DriveWindow windowId={w.id} driveId={w.content.driveId} />;
    case 'trash':
      return <TrashWindow windowId={w.id} />;
    default:
      return <div>Заглушка</div>;
  }
}

function AppContent() {
  const {
    windows,
    closeWindow,
    focusWindow,
    minimizeWindow,
    toggleMaximize,
    moveWindow,
    resizeWindow,
  } = useWindows();

  const activeId = windows
    .filter((w) => !w.minimized)
    .sort((a, b) => b.zIndex - a.zIndex)[0]?.id;

  return (
    <>
      <Desktop />
      {windows.map((w) => (
        <Window
          key={w.id}
          windowState={w}
          isActive={w.id === activeId}
          onClose={closeWindow}
          onFocus={focusWindow}
          onMinimize={minimizeWindow}
          onToggleMaximize={toggleMaximize}
          onMove={moveWindow}
          onResize={resizeWindow}
        >
          {renderWindowContent(w)}
        </Window>
      ))}
      <Taskbar windows={windows} />
    </>
  );
}

function AppWithAuth() {
  const { user } = useAuth();
  const [booting, setBooting] = useState(() => !sessionStorage.getItem('win95_booted'));

  useEffect(() => {
    if (!booting) return;
    const t = setTimeout(() => {
      sessionStorage.setItem('win95_booted', '1');
      setBooting(false);
    }, BOOT_MS);
    return () => clearTimeout(t);
  }, [booting]);

  if (booting) return <BootScreen />;
  if (!user) return <LoginScreen />;

  return (
    <WindowManagerProvider>
      <FilesystemProvider>
        <AppContent />
      </FilesystemProvider>
    </WindowManagerProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppWithAuth />
    </AuthProvider>
  );
}
