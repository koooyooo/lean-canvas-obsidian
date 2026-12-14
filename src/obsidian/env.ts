import type { MeasureText, Theme } from "../core";

let measureCtx: CanvasRenderingContext2D | null = null;

export const canvasMeasure: MeasureText = (text, font) => {
  measureCtx ??= createEl("canvas").getContext("2d");
  if (!measureCtx) return text.length * 8;
  measureCtx.font = font;
  return measureCtx.measureText(text).width;
};

export function readTheme(el: HTMLElement): Theme {
  const host = el.isConnected ? el : el.ownerDocument.body;
  const probe = host.createSpan({ cls: "lc-theme-probe" });
  const resolve = (cssVar: string, fallback: string): string => {
    probe.setCssProps({ color: fallback });
    probe.setCssProps({ color: `var(${cssVar}, ${fallback})` });
    return getComputedStyle(probe).color || fallback;
  };
  const theme: Theme = {
    background: resolve("--background-primary", "#ffffff"),
    text: resolve("--text-normal", "#1f2328"),
    muted: resolve("--text-muted", "#5c6370"),
    border: resolve("--background-modifier-border", "#c9ccd1"),
    accent: resolve("--interactive-accent", "#3b6ea5"),
    fontFamily: getComputedStyle(el.isConnected ? el : probe).fontFamily || "sans-serif",
  };
  probe.remove();
  return theme;
}

export async function copySvgAsPng(svg: string, width: number, height: number, scale = 2): Promise<void> {
  const png = rasterize(svg, width, height, scale);
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
}

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text);
}

export async function rasterize(svg: string, width: number, height: number, scale: number): Promise<Blob> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = createEl("canvas");
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0, width, height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("PNG encoding failed");
  return blob;
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = createEl("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
