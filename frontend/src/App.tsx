import { Desktop } from './components/Desktop';
import { Taskbar } from './components/Taskbar';
import { Window } from './components/Window';
import {
  WindowManagerProvider,
  useWindows,
} from './context/WindowManagerContext';
import { WindowState } from './types/window';

function renderWindowContent(w: WindowState) {
  switch (w.content.kind) {
    case 'drive':
      return (
        <div>
          <p>
            <b>Диск {w.content.driveId}</b>
          </p>
          <p>Здесь будет список файлов и прогресс-бар квоты.</p>
          <p>(пока заглушка)</p>
        </div>
      );
    case 'trash':
      return (
        <div>
          <p>Корзина пуста.</p>
        </div>
      );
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
      <AppContent />
    </WindowManagerProvider>
  );
}
