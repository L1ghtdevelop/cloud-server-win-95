import { Desktop } from './components/Desktop';
import { Taskbar } from './components/Taskbar';
import { Window } from './components/Window';
import { DriveWindow } from './components/DriveWindow';
import { TrashWindow } from './components/TrashWindow';
import { WindowManagerProvider, useWindows } from './context/WindowManagerContext';
import { FilesystemProvider } from './context/FilesystemContext';
import { WindowState } from './types/window';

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

export default function App() {
  return (
    <WindowManagerProvider>
      <FilesystemProvider>
        <AppContent />
      </FilesystemProvider>
    </WindowManagerProvider>
  );
}
