import { EditorConfigurationSchema, TEditorConfiguration } from '../../../documents/editor/core';

type TResult = { error: string; data?: undefined } | { data: TEditorConfiguration; error?: undefined };

const BLOCKED_ELEMENTS = ['script', 'iframe', 'object', 'embed', 'base', 'form'];

function isSafeUrl(value: string, attributeName: string) {
  const normalized = value.trim().replace(/[\u0000-\u0020]+/g, '').toLowerCase();
  if (normalized.startsWith('javascript:') || normalized.startsWith('vbscript:')) return false;
  if (normalized.startsWith('data:')) {
    return attributeName === 'src' && normalized.startsWith('data:image/');
  }
  return true;
}

/**
 * Converts an imported email into a single native EmailBuilder Html block.
 * This deliberately preserves the original markup instead of guessing at a
 * lossy conversion into Heading/Text/Image/Columns blocks.
 */
export default function convertHtmlToEmailBuilderJson(value: string): TResult {
  if (!value.trim()) return { error: 'Paste HTML or choose an .html file first.' };

  const parsed = new DOMParser().parseFromString(value, 'text/html');
  if (!parsed.body) return { error: 'Could not parse this HTML document.' };

  BLOCKED_ELEMENTS.forEach((tag) => {
    parsed.querySelectorAll(tag).forEach((element) => element.remove());
  });

  parsed.querySelectorAll('*').forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') {
        element.removeAttribute(attribute.name);
        return;
      }
      if (['href', 'src', 'xlink:href', 'action', 'formaction', 'background'].includes(name)) {
        if (!isSafeUrl(attribute.value, name)) element.removeAttribute(attribute.name);
      }
    });
  });

  const headStyles = Array.from(parsed.head.querySelectorAll('style'))
    .map((style) => style.outerHTML)
    .join('\n');
  const html = [headStyles, parsed.body.innerHTML].filter(Boolean).join('\n').trim();

  if (!html) return { error: 'The supplied HTML does not contain any renderable content.' };

  const configuration: TEditorConfiguration = {
    root: {
      type: 'EmailLayout',
      data: {
        backdropColor: '#F5F5F5',
        canvasColor: '#FFFFFF',
        textColor: '#262626',
        fontFamily: 'MODERN_SANS',
        childrenIds: ['imported-html'],
      },
    },
    'imported-html': {
      type: 'Html',
      data: {
        style: null,
        props: { contents: html },
      },
    },
  };

  const result = EditorConfigurationSchema.safeParse(configuration);
  if (!result.success) return { error: 'The HTML could not be converted into a valid EmailBuilder document.' };
  return { data: result.data };
}
