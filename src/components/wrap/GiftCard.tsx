import type { Ref } from "react";
import type { GiftCardFields } from "@/lib/gift-share";

function lines(text: string, limit: number) {
  const out: string[] = [];
  let line = "";
  for (const char of Array.from(text)) {
    if (char === "\n" || Array.from(line).length >= limit) {
      out.push(line);
      line = "";
      if (char === "\n") continue;
    }
    line += char;
  }
  if (line) out.push(line);
  return out;
}

/** A fixed-format vector postcard. Shared, unchanged, by screen and PDF. */
export function GiftCard({ gift, qr, ref }: { gift: GiftCardFields; qr: string | null; ref: Ref<SVGSVGElement> }) {
  const dense = (gift.to?.length ?? 0) + (gift.from?.length ?? 0) + (gift.note?.length ?? 0) > 220;
  const toSize = dense ? 22 : (gift.to?.length ?? 0) > 20 ? 27 : 34;
  const to = lines(`for ${gift.to || "you"}`, toSize === 34 ? 17 : toSize === 27 ? 21 : 26);
  const from = gift.from ? lines(`from ${gift.from}`, dense ? 30 : 26) : [];
  const fromY = 117 + (to.length - 1) * (toSize + 1);
  const noteY = fromY + from.length * (dense ? 15 : 20) + 14;
  const noteSize = dense ? 10 : (gift.note?.length ?? 0) > 100 ? 11 : 13;
  const note = gift.note ? lines(gift.note, noteSize === 13 ? 29 : noteSize === 11 ? 34 : 37) : [];
  const paperBottom = Math.max(145, noteY + note.length * (noteSize + 2) + 8);
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 423" role="img" aria-label={gift.to ? `Gift card for ${gift.to}` : "Chatwrap gift card"} className="block w-[300px] max-w-full shrink-0 font-sans">
      <rect width="300" height="423" className="fill-board" />
      {Array.from({ length: 17 }, (_, row) => Array.from({ length: 12 }, (_, col) => <circle key={`${row}-${col}`} cx={12 + col * 25} cy={12 + row * 25} r="0.7" className="fill-sage" opacity="0.4" />))}
      <rect x="-9" y="23" width="79" height="20" transform="rotate(-12 20 30)" className="fill-sage" opacity="0.85" />
      <rect x="250" y="365" width="67" height="21" transform="rotate(18 280 375)" className="fill-tomato" opacity="0.7" />
      <text x="26" y="58" fontSize="9" className="fill-ink">A CHATWRAP · FOR YOU</text>
      <g transform="rotate(-2 150 170)">
        <rect x="24" y="77" width="252" height={paperBottom - 77} rx="4" className="fill-paper" />
        <rect x="48" y="70" width="65" height="15" transform="rotate(-4 80 77)" className="fill-butter" opacity="0.85" />
        <rect x="38" y="109" width="220" height="10" className="fill-butter" opacity="0.55" />
        <text x="39" y="111" fontSize={toSize} className="font-hand fill-ink">
          {to.map((line, i) => <tspan key={i} x="39" dy={i ? toSize + 1 : 0}>{line}</tspan>)}
        </text>
        {from.length > 0 && <text x="39" y={fromY + 17} fontSize={dense ? 17 : 20} className="font-hand fill-ink" opacity="0.8">{from.map((line, i) => <tspan key={i} x="39" dy={i ? dense ? 15 : 20 : 0}>{line}</tspan>)}</text>}
        {note.length > 0 && <text x="39" y={noteY + 10} fontSize={noteSize} className="fill-ink">{note.map((line, i) => <tspan key={i} x="39" dy={i ? noteSize + 2 : 0}>{line}</tspan>)}</text>}
      </g>
      <g transform="rotate(2 80 347)">
        <rect x="24" y="299" width="107" height="107" rx="4" className="fill-paper" />
        <rect x="56" y="293" width="41" height="14" className="fill-mint" />
        {qr && <g transform="translate(35 312)" dangerouslySetInnerHTML={{ __html: qr }} />}
      </g>
      <text x="142" y="349" fontSize="20" className="font-hand fill-tomato">scan to unwrap ↙</text>
      <text x="143" y="368" fontSize="8" className="fill-ink" opacity="0.7">
        {lines(gift.url.replace(/^https?:\/\//, ""), 24).map((line, i) => <tspan key={i} x="143" dy={i ? 10 : 0}>{line}</tspan>)}
      </text>
    </svg>
  );
}
