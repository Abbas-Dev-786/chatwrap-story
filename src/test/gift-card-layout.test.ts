import { expect, it } from 'vitest';
import { giftCardLayout, wrapGiftText } from '@/lib/gift-card-layout';
it('keeps regular words together on the card', () => {
    const text = 'For all the little things that made this year ours.';
    const lines = wrapGiftText(text, 218, 13);
    expect(lines.join(' ')).toBe(text);
    expect(lines).not.toContain('t made this year ours.');
});
it('fits maximum-length gift fields above the QR sticker', () => {
    const fields = { title: 'Gift', url: 'https://chatwrap-story.netlify.app/w/abc12345', to: 'W'.repeat(60), from: 'W'.repeat(60), note: 'W'.repeat(280) };
    const layout = giftCardLayout(fields);
    expect(layout.bottom).toBeLessThanOrEqual(275);
    expect(layout.to.join('').replace(/^for/, '')).toBe(fields.to);
    expect(layout.from.join('').replace(/^from/, '')).toBe(fields.from);
    expect(layout.note.join('')).toBe(fields.note);
});
