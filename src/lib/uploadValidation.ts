export const MAX_RESUME_PDF_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMAGE_UPLOAD_BYTES = 1 * 1024 * 1024; // 1 MB

export function sanitizeFilename(raw: string, forcedExt: string): string {
  const base = raw
    .replace(/[/\\?%*:|"<>]/g, '-')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 80);
  const cleanBase = base.length > 0 ? base : 'file';
  return `${cleanBase}.${forcedExt.replace(/^\./, '')}`;
}

export function isPdfMagicBytes(buffer: Uint8Array): boolean {
  if (buffer.length < 5) return false;
  return (
    buffer[0] === 0x25 && // %
    buffer[1] === 0x50 && // P
    buffer[2] === 0x44 && // D
    buffer[3] === 0x46 && // F
    buffer[4] === 0x2d    // -
  );
}

export function detectSafeImageExtension(buffer: Uint8Array): 'png' | 'jpg' | 'webp' | null {
  if (buffer.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'webp';
  }
  return null;
}

export function decodeBase64Payload(base64OrDataUrl: string): Uint8Array | null {
  if (typeof base64OrDataUrl !== 'string' || base64OrDataUrl.trim().length === 0) {
    return null;
  }
  const stripped = base64OrDataUrl.includes(',')
    ? base64OrDataUrl.slice(base64OrDataUrl.indexOf(',') + 1)
    : base64OrDataUrl;
  const cleaned = stripped.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(cleaned)) {
    return null;
  }
  try {
    return Uint8Array.from(Buffer.from(cleaned, 'base64'));
  } catch {
    return null;
  }
}
