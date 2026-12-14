import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export interface ResolvedFonts {
  regular: string | null;
  bold: string | null;
  name: string;
}

const CANDIDATES: Array<{ name: string; regular: string; bold?: string }> = [
  // Bundled font (drop Amiri-Regular.ttf / Amiri-Bold.ttf into backend/assets/fonts)
  { name: 'Amiri', regular: 'assets/fonts/Amiri-Regular.ttf', bold: 'assets/fonts/Amiri-Bold.ttf' },
  { name: 'NotoNaskhArabic', regular: 'assets/fonts/NotoNaskhArabic-Regular.ttf', bold: 'assets/fonts/NotoNaskhArabic-Bold.ttf' },
  // Debian/Ubuntu `fonts-noto-core`
  {
    name: 'NotoNaskhArabic',
    regular: '/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf',
    bold: '/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf',
  },
  {
    name: 'NotoSansArabic',
    regular: '/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf',
    bold: '/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf',
  },
  // Alpine `font-noto-arabic`
  {
    name: 'NotoSansArabic',
    regular: '/usr/share/fonts/noto/NotoSansArabic-Regular.ttf',
    bold: '/usr/share/fonts/noto/NotoSansArabic-Bold.ttf',
  },
  // Windows system fonts (same order the Django app used)
  { name: 'Arial', regular: 'C:\\Windows\\Fonts\\arial.ttf', bold: 'C:\\Windows\\Fonts\\arialbd.ttf' },
  { name: 'Tahoma', regular: 'C:\\Windows\\Fonts\\tahoma.ttf', bold: 'C:\\Windows\\Fonts\\tahomabd.ttf' },
  { name: 'Times', regular: 'C:\\Windows\\Fonts\\times.ttf', bold: 'C:\\Windows\\Fonts\\timesbd.ttf' },
  // macOS
  { name: 'GeezaPro', regular: '/System/Library/Fonts/Supplemental/GeezaPro.ttc' },
  { name: 'Arial', regular: '/Library/Fonts/Arial Unicode.ttf' },
];

/**
 * Finds a TrueType font with Arabic glyphs: explicit env paths first, then bundled/system candidates,
 * then any `*arab*`/`*amiri*`/`*naskh*` file under /usr/share/fonts. Returns nulls when nothing is found
 * (the report then falls back to Helvetica, which cannot render Arabic).
 */
export function resolveFonts(envRegular?: string, envBold?: string): ResolvedFonts {
  const cwd = process.cwd();
  const abs = (p: string) => (p.startsWith('/') || /^[A-Za-z]:\\/.test(p) ? p : join(cwd, p));

  if (envRegular && existsSync(abs(envRegular))) {
    const bold = envBold && existsSync(abs(envBold)) ? abs(envBold) : abs(envRegular);
    return { regular: abs(envRegular), bold, name: 'Custom' };
  }
  for (const candidate of CANDIDATES) {
    const regular = abs(candidate.regular);
    if (existsSync(regular)) {
      const bold = candidate.bold && existsSync(abs(candidate.bold)) ? abs(candidate.bold) : regular;
      return { regular, bold, name: candidate.name };
    }
  }
  const found = scanFontsDir('/usr/share/fonts');
  if (found) return { regular: found, bold: found, name: 'System' };
  return { regular: null, bold: null, name: 'Helvetica' };
}

function scanFontsDir(dir: string, depth = 0): string | null {
  if (depth > 4 || !existsSync(dir)) return null;
  try {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const stats = statSync(full);
      if (stats.isDirectory()) {
        const nested = scanFontsDir(full, depth + 1);
        if (nested) return nested;
      } else if (/\.(ttf|otf)$/i.test(entry) && /(arab|amiri|naskh|kacst|dejavusans\.ttf)/i.test(entry)) {
        return full;
      }
    }
  } catch {
    /* unreadable directory */
  }
  return null;
}
