/** Browser-only on demand; no chat data or content requests leave the browser. */
export async function makeGiftPdf(svg: SVGSVGElement, kind: "card" | "print", url: string, title: string, paper: "a4" | "letter" = "a4") {
  const { jsPDF } = await import("jspdf");
  await import("svg2pdf.js");
  const pdf = new jsPDF({ unit: "mm", format: kind === "card" ? "a6" : paper, orientation: kind === "card" ? "portrait" : "landscape" });
  for (const [path, family] of [["instrument-sans.ttf", "Instrument Sans"], ["caveat.ttf", "Caveat"], ["fraunces.ttf", "Fraunces"]]) {
    if (!path || !family) continue;
    const response = await fetch(`/fonts/${path}`);
    if (!response.ok) throw new Error("Font unavailable");
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (const b of bytes) binary += String.fromCharCode(b);
    pdf.addFileToVFS(path, btoa(binary));
    pdf.addFont(path, family, "normal");
  }
  await document.fonts.ready;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  // Resolve semantic CSS into SVG presentation attributes the PDF renderer understands.
  const originals = [svg, ...Array.from(svg.querySelectorAll("*"))];
  const clones = [copy, ...Array.from(copy.querySelectorAll("*"))];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const rgb = (color: string) => {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const bytes = ctx.getImageData(0, 0, 1, 1).data;
    return `rgb(${bytes[0]},${bytes[1]},${bytes[2]})`;
  };
  for (let i = 0; i < originals.length; i++) {
    const src = originals[i];
    const dst = clones[i];
    if (!src || !dst) continue;
    const style = getComputedStyle(src);
    if (style.fill !== "none") dst.setAttribute("fill", rgb(style.fill));
    if (style.stroke !== "none") dst.setAttribute("stroke", rgb(style.stroke));
    dst.setAttribute("font-family", style.fontFamily.includes("Caveat") ? "Caveat" : style.fontFamily.includes("Fraunces") ? "Fraunces" : "Instrument Sans");
    dst.removeAttribute("class");
  }
  copy.setAttribute("width", "300");
  copy.setAttribute("height", "423");
  const x = kind === "card" ? 0 : (pdf.internal.pageSize.getWidth() - 210) / 2;
  const y = kind === "card" ? 0 : (pdf.internal.pageSize.getHeight() - 148) / 2;
  await pdf.svg(copy, { x, y, width: 105, height: 148 });
  // Tappable QR and written-link areas in the PDF.
  pdf.link(x + 8, y + 105, 87, 40, { url });
  if (kind === "print") {
    pdf.setLineDashPattern([2, 2], 0);
    pdf.setDrawColor(150);
    pdf.setLineWidth(0.2);
    pdf.rect(x, y, 210, 148);
    pdf.setLineDashPattern([1, 2], 0);
    pdf.line(x + 105, y, x + 105, y + 148);
    pdf.setFont("Instrument Sans", "normal");
    pdf.setFontSize(8);
    pdf.setTextColor(120);
    pdf.text("FOLD", x + 107, y + 5);
    pdf.setFont("Instrument Sans", "normal");
    pdf.setFontSize(9);
    pdf.setTextColor(120);
    pdf.text("Cut the outer dashed line. Fold the centre dotted line. Print at 100% size.", pdf.internal.pageSize.getWidth() / 2, y + 156, { align: "center" });
  }
  pdf.setProperties({ title });
  pdf.save(kind === "card" ? "chatwrap-gift-card.pdf" : "chatwrap-gift-card-print.pdf");
}
