import type { Ref } from "react";
import type { GiftCardFields } from "@/lib/gift-share";

import { giftCardLayout, wrapGiftText } from "@/lib/gift-card-layout";

/** A fixed-format vector postcard. Shared, unchanged, by screen and PDF. */
export function GiftCard({ gift, qr, ref }: { gift: GiftCardFields; qr: string | null; ref: Ref<SVGSVGElement> }) {
  const { size: toSize, fromSize, noteSize, to, from, note, fromY, noteY, bottom: paperBottom } = giftCardLayout(gift);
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
        {from.length > 0 && <text x="39" y={fromY} fontSize={fromSize} className="font-hand fill-ink" opacity="0.8">{from.map((line, i) => <tspan key={i} x="39" dy={i ? fromSize + 2 : 0}>{line}</tspan>)}</text>}
        {note.length > 0 && <text x="39" y={noteY} fontSize={noteSize} className="fill-ink">{note.map((line, i) => <tspan key={i} x="39" dy={i ? noteSize + 3 : 0}>{line}</tspan>)}</text>}
      </g>
      {paperBottom < 195 && <text x="26" y="231" fontSize="24" className="font-serif fill-ink"><tspan x="26">I made you</tspan><tspan x="26" dy="28">something.</tspan></text>}
      <g transform="rotate(2 80 347)">
        <rect x="24" y="299" width="107" height="107" rx="4" className="fill-paper" />
        <rect x="56" y="293" width="41" height="14" className="fill-mint" />
        {qr && <g transform="translate(35 312)" dangerouslySetInnerHTML={{ __html: qr }} />}
      </g>
      <text x="142" y="349" fontSize="20" className="font-hand fill-tomato">scan to unwrap ↙</text>
      <text x="143" y="368" fontSize="8" className="fill-ink" opacity="0.7">
        {wrapGiftText(gift.url.replace(/^https?:\/\//, ""), 125, 8).map((line, i) => <tspan key={i} x="143" dy={i ? 10 : 0}>{line}</tspan>)}
      </text>
    </svg>
  );
}
