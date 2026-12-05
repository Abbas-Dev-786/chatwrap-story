import { useEffect, useRef, useState } from "react";
import { Gift, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WrapContent } from "@/lib/wrap-types";
import { cn } from "@/lib/utils";

export function UnwrapIntro({ wrap, onOpen }: { wrap: WrapContent; onOpen: () => void }) {
  const [opening, setOpening] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const open = () => {
    if (opening) return;
    setOpening(true);
    timer.current = setTimeout(onOpen, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 150 : 950);
  };
  return (
    <div className={cn("dots absolute inset-0 z-20 flex flex-col items-center justify-center overflow-y-auto bg-board px-6 py-8 text-ink", opening && "unwrapping")}>
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">a little something for you</p>
      <div className={cn("relative mt-10 w-56", !opening && "present-bob")} aria-hidden>
        <div className="present-box relative h-40 rounded-b-md bg-sage shadow-paper">
          <div className="absolute inset-y-0 left-[44%] w-7 bg-butter" />
          <div className="absolute right-3 top-9 w-28 rotate-[-8deg] rounded-sm bg-paper p-3 text-ink shadow-paper">
            <p className="break-words font-hand text-[22px] leading-none">for {wrap.recipientName || "you"}</p>
          </div>
        </div>
        <div className="present-lid absolute -left-2 -top-5 h-8 w-60 rounded-sm bg-mint shadow-paper">
          <div className="absolute inset-y-0 left-[44%] w-7 bg-butter" />
          <div className="absolute -top-7 left-[calc(50%-38px)] flex">
            <span className="h-8 w-10 -rotate-12 rounded-[50%] border-[6px] border-butter" />
            <span className="-ml-1 h-8 w-10 rotate-12 rounded-[50%] border-[6px] border-butter" />
          </div>
        </div>
      </div>
      <h2 className="mt-8 max-w-full break-words text-center font-serif text-[32px] font-bold leading-tight">{wrap.recipientName ? `For ${wrap.recipientName}` : "Someone made you this."}</h2>
      {wrap.senderName && <p className="mt-2 break-words text-center font-hand text-[26px] text-tomato">with love, {wrap.senderName}</p>}
      {wrap.senderNote && <p className="mt-3 max-w-[30ch] break-words text-center text-sm leading-relaxed">{wrap.senderNote}</p>}
      <Button onClick={open} disabled={opening} className="mt-6 gap-2 rounded-full px-7 py-6 text-base shadow-paper"><Gift className="size-4" />{opening ? "Unwrapping…" : "Open your gift"}<ArrowRight className="size-4" /></Button>
      <Button variant="ghost" onClick={onOpen} disabled={opening} className="mt-2 text-xs text-muted-foreground">Skip to the stories</Button>
    </div>
  );
}
