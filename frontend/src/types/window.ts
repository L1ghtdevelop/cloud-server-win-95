export type WindowContent =
  | { kind: 'drive'; driveId: string }
  | { kind: 'folder'; driveId: string; path: string }
  | { kind: 'trash' }
  | { kind: 'login' }
  | { kind: 'register' }
  | { kind: 'placeholder'; text: string };

export interface WindowState {
  id: string;
  title: string;
  icon: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  minimized: boolean;
  maximized: boolean;
  prevBounds?: { x: number; y: number; width: number; height: number };
  content: WindowContent;
}
