import type { GiftCardFields } from './gift-share';

/** Conservative glyph widths keep the layout browser-safe and stable before fonts load. */
function units(s: string) {
  return Array.from(s).reduce((n, c) => n + (/\p{Script=Han}|\p{Script=Hangul}|\p{Script=Hiragana}|\p{Script=Katakana}|\p{Extended_Pictographic}/u.test(c) ? 1.1 : /[MWmw@]/.test(c) ? 1.12 : /[ilI.,'\s]/.test(c) ? 0.35 : 0.65), 0);
}
export function wrapGiftText(text: string, width: number, size: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      if (line && units(`${line} ${word}`) * size > width) { out.push(line.trimEnd()); line = ''; }
      for (const char of Array.from(word)) {
        if (units(line + char) * size > width) { out.push(line.trimEnd()); line = ''; }
        line += char;
      }
      line += ' ';
    }
    out.push(line.trimEnd());
  }
  return out;
}
export function giftCardLayout(gift: GiftCardFields) {
  let size = 34;
  for (;;) {
    const fromSize = Math.max(8, size * 0.6);
    const noteSize = Math.max(5.5, size * 0.38);
    const to = wrapGiftText(`for ${gift.to || 'you'}`, 218, size);
    const from = gift.from ? wrapGiftText(`from ${gift.from}`, 218, fromSize) : [];
    const note = gift.note ? wrapGiftText(gift.note, 218, noteSize) : [];
    const fromY = 111 + (to.length - 1) * (size + 1) + (from.length ? fromSize + 6 : 0);
    const noteY = fromY + Math.max(0, from.length - 1) * (fromSize + 2) + (note.length ? noteSize + 12 : 0);
    const bottom = Math.max(145, noteY + Math.max(0, note.length - 1) * (noteSize + 3) + 14);
    if (bottom <= 275 || size <= 8) return { size, fromSize, noteSize, to, from, note, fromY, noteY, bottom };
    size -= 1;
  }
}
