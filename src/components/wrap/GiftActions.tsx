import { GiftCard } from "./GiftCard";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Download, MessageCircle, Printer, Share2 } from "lucide-react";
import { giftMessage, whatsappLink, type GiftCardFields } from "@/lib/gift-share";
import { cn } from "@/lib/utils";

/** Send / share / QR / PDF gift card for a published wrap. Uses only published gift fields. */
export function GiftActions({ gift }: { gift: GiftCardFields }) {
  const message = giftMessage(gift.url, gift.to);
  const [qr, setQr] = useState<string | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [busy, setBusy] = useState<null | "card" | "print">(null);
  const cardRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    setCanShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
    let live = true;
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
    void import("qrcode").then(async (QR) => {
      // qrcode needs hex colours; resolve the ink token through a canvas.
      const c = document.createElement("canvas").getContext("2d");
      let dark = "#163B2E";
      if (c && ink) {
        c.fillStyle = ink;
        dark = c.fillStyle.startsWith("#") ? c.fillStyle : dark;
      }
      const svg = await QR.toString(gift.url, {
        type: "svg",
        margin: 0,
        errorCorrectionLevel: "M",
        color: { dark, light: "#0000" },
      });
      if (live) setQr(svg.replace("<svg", '<svg width="84" height="84"'));
    }).catch(() => { if (live) toast.error("Couldn't make the QR code. You can still share the link."); });
    return () => {
      live = false;
    };
  }, [gift.url]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success("Message copied. Paste it anywhere.");
    } catch {
      toast.error("Couldn't copy automatically. Copy the link above instead.");
    }
  };

  const share = async () => {
    if (!canShare) return copy();
    try {
      await navigator.share({ title: "I made you something", text: message });
    } catch (e) {
      if ((e as Error).name !== "AbortError") await copy();
    }
  };

  const download = async (kind: "card" | "print") => {
    const node = cardRef.current;
    if (!node || busy) return;
    setBusy(kind);
    try {
      const { makeGiftPdf } = await import("@/lib/gift-pdf");
      await makeGiftPdf(node, kind, gift.url, gift.to ? `A gift for ${gift.to}` : "A Chatwrap gift");
    } catch {
      toast.error("Couldn't make the PDF. Try again, or screenshot the card.");
    } finally {
      setBusy(null);
    }
  };

  const btn =
    "press inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-transform active:scale-95";

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Button asChild className={cn(btn, "bg-primary text-primary-foreground")}><a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
          <MessageCircle className="size-4" aria-hidden /> Send on WhatsApp
        </a></Button>
        <Button type="button" onClick={share} className={cn(btn, "bg-butter text-ink hover:-rotate-1")}>
          <Share2 className="size-4" aria-hidden /> {canShare ? "Share…" : "Copy message"}
        </Button>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm font-medium text-foreground">Or give it in person</p>
        <p className="text-sm text-muted-foreground">Print the card, or send the PDF. The QR code opens the wrap.</p>
        <div className="mt-4 flex justify-center">
          <GiftCard ref={cardRef} gift={gift} qr={qr} />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Button type="button" disabled={!qr || !!busy} onClick={() => download("card")} className={cn(btn, "border border-border bg-background text-foreground disabled:opacity-50")}>
            <Download className="size-4" aria-hidden /> {busy === "card" ? "Making it…" : "Gift card PDF"}
          </Button>
          <Button type="button" disabled={!qr || !!busy} onClick={() => download("print")} className={cn(btn, "border border-border bg-background text-foreground disabled:opacity-50")}>
            <Printer className="size-4" aria-hidden /> {busy === "print" ? "Making it…" : "Print version (A4)"}
          </Button>
        </div>
      </div>
    </div>
  );
}

