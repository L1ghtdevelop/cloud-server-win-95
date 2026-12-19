function PixelArt({
  grid,
  palette,
  size = 32,
}: {
  grid: string[];
  palette: Record<string, string>;
  size?: number;
}) {
  const width = grid[0].length;
  const height = grid.length;
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      style={{ display: 'block' }}
    >
      {grid.map((row, y) =>
        [...row].map((ch, x) => {
          const fill = palette[ch];
          if (!fill) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
        })
      )}
    </svg>
  );
}

const CD_PALETTE: Record<string, string> = {
  K: '#000000', W: '#ffffff', L: '#c0c0c0', G: '#808080',
  S: '#dfdfdf', T: '#008080', C: '#00ffff', B: '#00ff00',
  Y: '#ffff00', M: '#ff00ff',
};

const CD_GRID: string[] = [
  '................',
  '.....KLLLLK.....',
  '....KLCBYSLK....',
  '...KCCBYWSLSK...',
  '..KBCBYWSLGLGK..',
  '.KBCYMLWSLGLGSK.',
  '.KBYMLKKKKSLGSK.',
  '.KBYMLKWWKSLGSK.',
  '.KGLSLKWWKTCBYK.',
  '.KLGLSKKKKTCBYK.',
  '.KLSGLSGTCBYMLK.',
  '..KLGLSTCBYMLK..',
  '...KGLSTCBYMK...',
  '....KLSTCBYK....',
  '.....KLLLLK.....',
  '................',
];

export function DriveIcon() {
  return <PixelArt grid={CD_GRID} palette={CD_PALETTE} size={32} />;
}

const FOLDER_PALETTE: Record<string, string> = { K: '#000000', Y: '#ffff00' };

const FOLDER_GRID: string[] = [
  '................',
  '..KKKKK.........',
  '.KYYYYYK........',
  '.KYYYYYYKKKKKKK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KYYYYYYYYYYYYK.',
  '.KKKKKKKKKKKKKK.',
  '................',
];

export function FolderIcon({ size = 16 }: { size?: number }) {
  return <PixelArt grid={FOLDER_GRID} palette={FOLDER_PALETTE} size={size} />;
}

const FILE_PALETTE: Record<string, string> = {
  K: '#000000', W: '#ffffff', G: '#808080',
};

const FILE_GRID: string[] = [
  '................',
  '..KKKKKKKK......',
  '..KWWWWWWKK.....',
  '..KWWWWWWKWK....',
  '..KWWWWWWKKKK...',
  '..KWWWWWWWWWK...',
  '..KWGGGGGGGWK...',
  '..KWWWWWWWWWK...',
  '..KWGGGGGGGWK...',
  '..KWWWWWWWWWK...',
  '..KWGGGGGWWWK...',
  '..KWWWWWWWWWK...',
  '..KWGGGWWWWWK...',
  '..KWWWWWWWWWK...',
  '..KKKKKKKKKKK...',
  '................',
];

export function FileIcon({ size = 16 }: { size?: number }) {
  return <PixelArt grid={FILE_GRID} palette={FILE_PALETTE} size={size} />;
}

export function TrashIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" shapeRendering="crispEdges">
      <rect x="4" y="6" width="24" height="3" fill="#dfdfdf" />
      <rect x="4" y="6" width="24" height="1" fill="#ffffff" />
      <rect x="4" y="8" width="24" height="1" fill="#000000" />
      <rect x="12" y="3" width="8" height="3" fill="#808080" />
      <rect x="6" y="9" width="20" height="19" fill="#c0c0c0" />
      <rect x="6" y="9" width="20" height="1" fill="#ffffff" />
      <rect x="6" y="27" width="20" height="1" fill="#000000" />
      <rect x="6" y="9" width="1" height="19" fill="#ffffff" />
      <rect x="25" y="9" width="1" height="19" fill="#000000" />
      <rect x="10" y="12" width="1" height="14" fill="#808080" />
      <rect x="14" y="12" width="1" height="14" fill="#808080" />
      <rect x="18" y="12" width="1" height="14" fill="#808080" />
      <rect x="22" y="12" width="1" height="14" fill="#808080" />
    </svg>
  );
}
