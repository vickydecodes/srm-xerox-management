export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
];

const ALLOWED_ATTACHMENT_EXTENSIONS = /\.(pdf|png|jpe?g|webp|gif)$/i;

const SAFE_DATA_URI_REGEX =
  /^data:(image\/(?:png|jpeg|jpg|webp|gif)|application\/pdf);base64,[A-Za-z0-9+/=\s]+$/i;

export const isAllowedAttachmentFile = (file) => {
  if (!file) return false;
  if (file.type && ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.type.toLowerCase())) {
    return true;
  }
  if (!file.type && typeof file.name === 'string') {
    return ALLOWED_ATTACHMENT_EXTENSIONS.test(file.name);
  }
  return false;
};

/**
 * Validates that a URL or data URI uses a safe scheme (blocks javascript:,
 * vbscript:, data:text/html, data:image/svg+xml, etc.).
 */
export const getSafeUrl = (value) => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (trimmed.startsWith('blob:')) {
    return trimmed;
  }

  if (/^data:/i.test(trimmed)) {
    return SAFE_DATA_URI_REGEX.test(trimmed) ? trimmed : null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
};

/**
 * Safely opens an image/PDF proof or attachment in a new tab without using
 * document.write or HTML string interpolation.
 */
export const openSafeAttachment = (value) => {
  const safeUrl = getSafeUrl(value);
  if (!safeUrl) return false;

  if (/^data:/i.test(safeUrl)) {
    const commaIdx = safeUrl.indexOf(',');
    const header = safeUrl.slice(0, commaIdx);
    const base64 = safeUrl.slice(commaIdx + 1).replace(/\s/g, '');
    const mimeMatch = header.match(/^data:([^;]+);base64$/i);
    const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }

    const blob = new Blob([bytes], { type: mimeType });
    const blobUrl = window.URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    return true;
  }

  window.open(safeUrl, '_blank', 'noopener,noreferrer');
  return true;
};
