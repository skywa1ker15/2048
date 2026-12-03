import { Theme } from '../data/themes';
import { tileVisual } from './Board';

/** Static 2x2 tile swatch for shop cards. */
export function Swatch({ theme, tileStyle = 'solid', values = [8, 128, 512, 2048] }: { theme: Theme; tileStyle?: string; values?: number[] }) {
  const size = 34;
  return (
    <div className={`swatch ${theme.holo ? 'holo' : ''}`} style={{ background: theme.bg }}>
      <div className={`swatch-board style-${tileStyle}`} style={{ background: theme.board, borderColor: theme.boardBorder }}>
        {values.map((v) => (
          <div key={v} className="tile-inner static" style={{ ...tileVisual(theme, v, tileStyle, 1, size), width: size, height: size, fontSize: v >= 1000 ? 10 : 12 }}><span>{v}</span></div>
        ))}
      </div>
    </div>
  );
}
