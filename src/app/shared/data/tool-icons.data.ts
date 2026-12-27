import type { IconName } from './icon-paths.data';

/**
 * Tool id → line icon, replacing the emoji glyphs carried in the `TOOLS`
 * registry. Emoji render inconsistently across platforms and can't inherit
 * brand color; these stroke icons do both. The registry keeps its `icon`
 * field for any surface still reading it.
 */
export const TOOL_ICONS: Record<string, IconName> = {
  // Career tools
  'resume-builder':    'briefcase',
  'portfolio-builder': 'globe',
  'cover-letter':      'mail',
  'biodata-maker':     'user',
  'ats-checker':       'file-check',

  // Core utilities
  'bg-remover':   'scissors',
  'image-to-pdf': 'image',
  'pdf-to-word':  'file-text',
  'word-to-pdf':  'file-text',
  'pdf-editor':   'sliders',
  'image-editor': 'crop',
  'compress':     'archive',
  'text-to-pdf':  'file-text',

  // Advanced PDF
  'pdf-to-jpg':    'image',
  'watermark-pdf': 'layers',
  'sign-pdf':      'signature',
  'redact-pdf':    'eraser',
  'page-numbers':  'hash',
  'pdf-to-pdfa':   'shield-check',
  'compare-pdfs':  'search',
  'ocr':           'eye',

  // Security / organisation
  'unlock-pdf':   'key',
  'protect-pdf':  'shield',
  'organize-pdf': 'shuffle',

  // Extended converters
  'pdf-to-txt':      'list',
  'pdf-to-markdown': 'code',
  'pdf-to-json':     'code',
  'pdf-to-xml':      'code',
  'pdf-to-csv':      'table',
  'pdf-to-epub':     'book',
  'pdf-to-pptx':     'presentation',
  'pdf-to-excel':    'table',
  'heic-to-jpg':     'image',
  'gif-to-pdf':      'image',
  'markdown-to-pdf': 'file-text',
  'csv-to-pdf':      'table',
  'html-to-pdf':     'globe',
  'svg-to-pdf':      'maximize',
};
