export interface DialogButton {
  label: string;
  onClick: () => void;
}

interface Props {
  title: string;
  message: string;
  buttons: DialogButton[];
  onClose?: () => void;
}

export function MessageBox({ title, message, buttons, onClose }: Props) {
  const close = onClose ?? buttons[buttons.length - 1]?.onClick;

  return (
    <div className="win95-modal-overlay">
      <div className="win95-window win95-dialog">
        <div className="win95-titlebar active">
          <span className="win95-titlebar-text">{title}</span>
          <div className="win95-titlebar-buttons">
            <button className="win95-titlebar-btn" aria-label="Закрыть" onClick={close}>
              ✕
            </button>
          </div>
        </div>
        <div className="win95-dialog-body">{message}</div>
        <div className="win95-dialog-buttons">
          {buttons.map((b) => (
            <button key={b.label} className="win95-button" onClick={b.onClick}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
