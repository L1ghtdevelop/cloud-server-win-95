import { useCallback } from 'react';

/**
 * Возвращает обработчик onMouseDown.
 * onMove получает СУММАРНУЮ дельту от точки старта драга.
 * onStart вызывается один раз в момент нажатия — удобно для сохранения
 * начальной позиции элемента.
 */
export function useDrag(
  onMove: (dx: number, dy: number) => void,
  onStart?: () => void
) {
  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();

      const startX = e.clientX;
      const startY = e.clientY;
      onStart?.();

      const handleMove = (ev: MouseEvent) => {
        onMove(ev.clientX - startX, ev.clientY - startY);
      };

      const handleUp = () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
      };

      document.addEventListener('mousemove', handleMove);
      document.addEventListener('mouseup', handleUp);
    },
    [onMove, onStart]
  );

  return onMouseDown;
}
