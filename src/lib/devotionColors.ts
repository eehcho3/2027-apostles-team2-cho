export const accents = {
  Blue: '#4181D9',
  Brown: '#A67C52',
  Green: '#879875',
  Purple: '#72566F',
  Black: '#505050',
  Yellow: '#E6C500',
  Pink: '#D86C95',
} as const;

export type ColorMode = keyof typeof accents;
export const colorModes = Object.keys(accents) as ColorMode[];
const colorModeStorage = 'devotion-color-mode:v1';

export function initialColorMode(): ColorMode {
  try { return colorModes.find(mode => mode === localStorage.getItem(colorModeStorage)) ?? 'Blue'; }
  catch { return 'Blue'; }
}

export function rememberColorMode(mode: ColorMode) {
  try { localStorage.setItem(colorModeStorage, mode); } catch { /* The choice still applies to this page. */ }
}

function relativeLuminance(channels: number[]) {
  const [r, g, b] = channels.map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function createAccentStyle(color: string) {
  const channels = [1, 3, 5].map(offset => Number.parseInt(color.slice(offset, offset + 2), 16) / 255);
  const luminance = relativeLuminance(channels);
  const badgeTint = 0.09;
  const badgeLuminance = relativeLuminance(channels.map(channel => 1 - badgeTint + channel * badgeTint));
  let strength = 100;
  while ((badgeLuminance + 0.05) / (relativeLuminance(channels.map(channel => channel * strength / 100)) + 0.05) < 4.55) strength -= 2;
  return {
    '--dev-accent': color,
    '--dev-accent-ink': luminance > 0.179 ? '#000' : '#fff',
    '--dev-accent-text': luminance > 0.16 ? 'var(--dev-ink)' : color,
    '--dev-accent-large': luminance > 0.3 ? 'var(--dev-ink)' : color,
    '--dev-role-paper': `color-mix(in srgb, ${color} ${badgeTint * 100}%, white)`,
    '--dev-role-ink': `color-mix(in srgb, ${color} ${strength}%, black)`,
  };
}

const accentStyles = new Map(colorModes.map(mode => [mode, createAccentStyle(accents[mode])]));
export const accentStyle = (mode: ColorMode) => accentStyles.get(mode);
