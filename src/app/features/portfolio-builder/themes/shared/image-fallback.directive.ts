import { Directive, ElementRef, inject, input } from '@angular/core';

/**
 * Replaces an image that fails to load with a designed placeholder, instead of
 * the browser's broken-image icon.
 *
 * Templates already handle the *absent* case — an empty `photoUrl` renders an
 * initials block. What they could not handle was a URL that exists but does
 * not resolve: a deleted upload, an expired third-party link, a stale
 * reference. That produced a broken-image glyph on a published personal site,
 * which is the worst place for one.
 *
 * The placeholder is generated as an inline SVG data URI, so it needs no
 * network request (the network is the thing that just failed) and no asset to
 * deploy. Its colours are read from the live `--pf-*` tokens on the element,
 * so it matches whichever template and appearance mode is active rather than
 * being a grey box pasted onto a dark page.
 *
 * Layout is preserved because the element keeps its own box: every `<img>` in
 * these templates carries width/height or an aspect-ratio from CSS, and the
 * generated SVG adopts the same intrinsic ratio.
 */
@Directive({
  selector: 'img[pfImg]',
  standalone: true,
  host: {
    '(error)': 'onError()',
  },
})
export class ImageFallbackDirective {
  /** Shapes the placeholder: a portrait gets initials, everything else a mark. */
  readonly pfImg = input<'avatar' | 'cover'>('cover');
  /** Name to derive initials from, for avatar placeholders. */
  readonly pfImgName = input<string>('');

  private readonly el = inject(ElementRef<HTMLImageElement>);
  private failed = false;

  onError(): void {
    // A failed placeholder must not re-trigger this and loop forever.
    if (this.failed) return;
    this.failed = true;

    const img = this.el.nativeElement;
    const styles = getComputedStyle(img);
    const read = (name: string, fallback: string) =>
      (styles.getPropertyValue(name) || '').trim() || fallback;

    const surface = read('--pf-surface', '#eef1f6');
    const muted = read('--pf-muted', '#7a8599');
    const accent = read('--pf-accent', '#2563eb');

    // Keep the box the layout already reserved. Falling back to 4:3 only
    // matters for an image with neither attribute nor rendered size.
    const w = img.naturalWidth || img.width || Math.round(img.getBoundingClientRect().width) || 400;
    const h = img.naturalHeight || img.height || Math.round(img.getBoundingClientRect().height) || 300;

    img.src = this.pfImg() === 'avatar'
      ? avatarSvg(w, h, initialsOf(this.pfImgName()), surface, accent)
      : coverSvg(w, h, surface, muted);
    img.setAttribute('data-pf-fallback', 'true');
    // The placeholder carries no information the caption does not already give.
    img.setAttribute('alt', img.getAttribute('alt') || '');
  }
}

function initialsOf(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2);
  return parts.map(p => p[0]?.toUpperCase() ?? '').join('') || '·';
}

/** Data URIs must be escaped, not base64'd — keeps them readable and small. */
function toDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s+/g, ' ').trim())}`;
}

function avatarSvg(w: number, h: number, initials: string, bg: string, fg: string): string {
  const size = Math.min(w, h);
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
      <rect width="${w}" height="${h}" fill="${bg}"/>
      <text x="50%" y="50%" dy="0.35em" text-anchor="middle" fill="${fg}"
            font-family="system-ui, -apple-system, 'Segoe UI', sans-serif"
            font-size="${Math.round(size * 0.34)}" font-weight="700"
            letter-spacing="${Math.round(size * 0.01)}">${initials}</text>
    </svg>`);
}

function coverSvg(w: number, h: number, bg: string, fg: string): string {
  // A small centred image mark, scaled to the box so it never dominates a
  // thumbnail or disappears in a full-width band.
  const s = Math.max(18, Math.min(w, h) * 0.18);
  const cx = w / 2, cy = h / 2;
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">
      <rect width="${w}" height="${h}" fill="${bg}"/>
      <g transform="translate(${cx - s / 2} ${cy - s / 2})" fill="none" stroke="${fg}"
         stroke-width="${Math.max(1.2, s * 0.06)}" stroke-linecap="round" stroke-linejoin="round" opacity="0.55">
        <rect x="0" y="${s * 0.12}" width="${s}" height="${s * 0.76}" rx="${s * 0.1}"/>
        <circle cx="${s * 0.3}" cy="${s * 0.38}" r="${s * 0.08}"/>
        <path d="M${s * 0.08} ${s * 0.72} L${s * 0.36} ${s * 0.48} L${s * 0.6} ${s * 0.66} L${s * 0.74} ${s * 0.56} L${s * 0.92} ${s * 0.72}"/>
      </g>
    </svg>`);
}
