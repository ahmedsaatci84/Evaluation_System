import PDFDocument from 'pdfkit';

export const PDF_COLORS = {
  primary: '#2c3e50',
  secondary: '#3498db',
  accent: '#27ae60',
  lightGray: '#ecf0f1',
  separator: '#95a5a6',
  green: '#27ae60',
  orange: '#e67e22',
  red: '#c0392b',
  gray: '#7f8c8d',
  white: '#ffffff',
  black: '#000000',
};

export const INCH = 72;

interface TextRun {
  text: string;
  rtl: boolean;
}

const ARABIC = /[؀-ۿݐ-ݿࢠ-ࣿﭐ-﷿ﹰ-﻿]/;
const STRONG_LTR = /[A-Za-z0-9À-ɏ]/;

/**
 * Splits a string into Arabic and non-Arabic runs. Neutral characters (spaces, punctuation)
 * stick to the preceding run. Each run is drawn as one PDFKit text call: fontkit shapes and
 * reverses the Arabic runs, while numbers and Latin stay in logical order.
 */
export function splitRuns(text: string): TextRun[] {
  const runs: TextRun[] = [];
  let current: TextRun | null = null;
  let pendingNeutral = '';
  for (const ch of text) {
    const rtl = ARABIC.test(ch) ? true : STRONG_LTR.test(ch) ? false : null;
    if (rtl === null) {
      if (current) current.text += ch;
      else pendingNeutral += ch;
      continue;
    }
    if (!current || current.rtl !== rtl) {
      current = { text: pendingNeutral + ch, rtl };
      pendingNeutral = '';
      runs.push(current);
    } else {
      current.text += ch;
    }
  }
  if (pendingNeutral) {
    if (current) current.text += pendingNeutral;
    else runs.push({ text: pendingNeutral, rtl: false });
  }
  return runs;
}

/**
 * PDFKit's font layer normally splits a string on spaces and shapes each word on its own, then
 * concatenates the words left-to-right: letters inside an Arabic word are mirrored, but the words
 * themselves stay in logical (typing) order, i.e. visually reversed. Passing `features` makes
 * PDFKit hand the whole run to fontkit in one piece, which shapes and mirrors it as a unit, so
 * Arabic words (and the spaces between them) read right-to-left.
 */
type RunOptions = Pick<PDFKit.Mixins.TextOptions, 'features'>;
const RTL_RUN_OPTIONS: RunOptions = { features: [] };

function runOptions(run: TextRun): RunOptions {
  return run.rtl ? RTL_RUN_OPTIONS : {};
}

/**
 * A run whose direction differs from the paragraph's (e.g. a number inside an Arabic sentence)
 * would carry its trailing space on the wrong visual side. Moving it to the front puts the gap
 * between this run and the next one in reading order.
 */
function orientRun(run: TextRun, paragraphRtl: boolean): TextRun {
  if (run.rtl === paragraphRtl) return run;
  const match = /\s+$/.exec(run.text);
  if (!match || match.index === 0) return run;
  return { ...run, text: match[0] + run.text.slice(0, match.index) };
}

export interface TextStyle {
  font?: 'regular' | 'bold';
  size?: number;
  color?: string;
}

export interface LineOptions extends TextStyle {
  align?: 'left' | 'right' | 'center';
  /** Paragraph direction. RTL lays runs out right-to-left (Arabic reports). */
  rtl?: boolean;
}

/**
 * Thin layer over PDFKit that knows about the registered Arabic font pair and can lay out
 * bidirectional lines without a full bidi algorithm (see `splitRuns`).
 */
export class PdfCanvas {
  readonly doc: InstanceType<typeof PDFDocument>;
  readonly width: number;
  readonly height: number;
  private readonly fonts: { regular: string; bold: string };
  private readonly chunks: Buffer[] = [];

  constructor(fontPaths: { regular: string | null; bold: string | null }) {
    this.doc = new PDFDocument({ size: 'A4', margin: INCH, autoFirstPage: true, bufferPages: false });
    this.width = this.doc.page.width;
    this.height = this.doc.page.height;
    this.doc.on('data', (chunk: Buffer) => this.chunks.push(chunk));

    if (fontPaths.regular) {
      this.doc.registerFont('Report', fontPaths.regular);
      this.doc.registerFont('Report-Bold', fontPaths.bold ?? fontPaths.regular);
      this.fonts = { regular: 'Report', bold: 'Report-Bold' };
    } else {
      this.fonts = { regular: 'Helvetica', bold: 'Helvetica-Bold' };
    }
  }

  fontName(style: TextStyle['font']): string {
    return style === 'bold' ? this.fonts.bold : this.fonts.regular;
  }

  applyStyle(style: TextStyle): void {
    this.doc.font(this.fontName(style.font)).fontSize(style.size ?? 10).fillColor(style.color ?? PDF_COLORS.black);
  }

  widthOf(text: string, style: TextStyle): number {
    this.applyStyle(style);
    return this.doc.widthOfString(text);
  }

  /** Draws a single line inside [x, x + width] honouring alignment and paragraph direction. */
  line(text: string, x: number, y: number, width: number, options: LineOptions = {}): void {
    if (!text) return;
    this.applyStyle(options);
    const runs = splitRuns(text).map((run) => orientRun(run, !!options.rtl));
    const widths = runs.map((run) => this.doc.widthOfString(run.text, runOptions(run)));
    const total = widths.reduce((sum, w) => sum + w, 0);
    const align = options.align ?? (options.rtl ? 'right' : 'left');
    let cursor = align === 'right' ? x + width - total : align === 'center' ? x + (width - total) / 2 : x;
    const order = options.rtl ? runs.map((_, i) => runs.length - 1 - i) : runs.map((_, i) => i);
    for (const index of order) {
      this.doc.text(runs[index].text, cursor, y, { lineBreak: false, continued: false, ...runOptions(runs[index]) });
      cursor += widths[index];
    }
  }

  /** Greedy word wrap using the real glyph widths of the active style. */
  wrap(text: string, maxWidth: number, style: TextStyle): string[] {
    this.applyStyle(style);
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
      const words = paragraph.split(/\s+/).filter(Boolean);
      let current = '';
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (this.doc.widthOfString(candidate) <= maxWidth || !current) {
          current = candidate;
        } else {
          lines.push(current);
          current = word;
        }
      }
      if (current) lines.push(current);
    }
    return lines;
  }

  /** Draws wrapped text and returns the y position after the last line. */
  paragraph(text: string, x: number, y: number, width: number, options: LineOptions & { lineHeight?: number } = {}): number {
    const size = options.size ?? 10;
    const lineHeight = options.lineHeight ?? size * 1.45;
    for (const line of this.wrap(text, width, options)) {
      this.line(line, x, y, width, options);
      y += lineHeight;
    }
    return y;
  }

  rect(x: number, y: number, width: number, height: number, color: string): void {
    this.doc.save().rect(x, y, width, height).fill(color).restore();
  }

  hline(x1: number, x2: number, y: number, color: string, lineWidth = 1, dash?: [number, number]): void {
    this.doc.save().strokeColor(color).lineWidth(lineWidth);
    if (dash) this.doc.dash(dash[0], { space: dash[1] });
    this.doc.moveTo(x1, y).lineTo(x2, y).stroke().restore();
  }

  newPage(): void {
    this.doc.addPage();
  }

  finish(): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      this.doc.on('end', () => resolve(Buffer.concat(this.chunks)));
      this.doc.on('error', reject);
      this.doc.end();
    });
  }
}
