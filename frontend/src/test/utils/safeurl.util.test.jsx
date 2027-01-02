import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getSafeUrl,
  isAllowedAttachmentFile,
  openSafeAttachment,
} from '@/core/utils/safeurl.util';

describe('safeurl.util', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getSafeUrl', () => {
    it('allows https, http, relative paths, blob URLs, and safe image/PDF base64 data URIs', () => {
      expect(getSafeUrl('https://example.com/file.pdf')).toBe('https://example.com/file.pdf');
      expect(getSafeUrl('http://localhost:3000/uploads/a.png')).toBe('http://localhost:3000/uploads/a.png');
      expect(getSafeUrl('/uploads/doc.pdf')).toBe('/uploads/doc.pdf');
      expect(getSafeUrl('blob:http://localhost:5175/123')).toBe('blob:http://localhost:5175/123');
      expect(getSafeUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(
        'data:image/png;base64,iVBORw0KGgo='
      );
      expect(getSafeUrl('data:application/pdf;base64,JVBERi0xLjQ=')).toBe(
        'data:application/pdf;base64,JVBERi0xLjQ='
      );
    });

    it('blocks javascript:, vbscript:, protocol-relative //, data:text/html, and SVG data URIs', () => {
      expect(getSafeUrl('javascript:alert(1)')).toBeNull();
      expect(getSafeUrl('  JAVASCRIPT:alert(1)')).toBeNull();
      expect(getSafeUrl('vbscript:msgbox(1)')).toBeNull();
      expect(getSafeUrl('//evil.example/payload.js')).toBeNull();
      expect(getSafeUrl('data:text/html;base64,PHNjcmlwdD4=')).toBeNull();
      expect(getSafeUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBeNull();
      expect(getSafeUrl('')).toBeNull();
      expect(getSafeUrl(null)).toBeNull();
    });
  });

  describe('isAllowedAttachmentFile', () => {
    it('accepts PDF and raster image MIME types and rejects HTML/JS/SVG files', () => {
      expect(isAllowedAttachmentFile({ name: 'draft.pdf', type: 'application/pdf' })).toBe(true);
      expect(isAllowedAttachmentFile({ name: 'poster.png', type: 'image/png' })).toBe(true);
      expect(isAllowedAttachmentFile({ name: 'photo.jpg', type: 'image/jpeg' })).toBe(true);
      expect(isAllowedAttachmentFile({ name: 'exploit.html', type: 'text/html' })).toBe(false);
      expect(isAllowedAttachmentFile({ name: 'icon.svg', type: 'image/svg+xml' })).toBe(false);
      expect(isAllowedAttachmentFile({ name: 'script.js', type: 'application/javascript' })).toBe(
        false
      );
    });
  });

  describe('openSafeAttachment', () => {
    it('rejects unsafe URLs without opening a window', () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      expect(openSafeAttachment('javascript:alert(1)')).toBe(false);
      expect(openSpy).not.toHaveBeenCalled();
    });

    it('opens valid URLs with noopener,noreferrer and converts data URIs to blob URLs', () => {
      const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
      window.URL.createObjectURL = vi.fn(() => 'blob:safe-doc');
      window.URL.revokeObjectURL = vi.fn();

      expect(openSafeAttachment('https://example.com/proof.pdf')).toBe(true);
      expect(openSpy).toHaveBeenCalledWith(
        'https://example.com/proof.pdf',
        '_blank',
        'noopener,noreferrer'
      );

      expect(openSafeAttachment('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
      expect(window.URL.createObjectURL).toHaveBeenCalled();
      expect(openSpy).toHaveBeenLastCalledWith('blob:safe-doc', '_blank', 'noopener,noreferrer');
    });
  });
});
