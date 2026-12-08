/* eslint-disable curly */

import { EditorConfigurationSchema, TEditorConfiguration } from '../../../documents/editor/core';

type TResult = { error: string; data?: undefined } | { data: TEditorConfiguration; error?: undefined };

const BLOCKED_ELEMENTS = ['script', 'iframe', 'object', 'embed', 'base', 'form', 'meta', 'link'];
const FONT_FAMILY = 'MODERN_SANS' as const;
const DEFAULT_PADDING = { top: 0, bottom: 0, right: 0, left: 0 };

function safeUrl(value: string, attributeName: string) {
  const normalized = Array.from(value.trim())
    .filter((character) => character.charCodeAt(0) > 32)
    .join('')
    .toLowerCase();
  if (/^(javascript|vbscript):/.test(normalized)) return false;
  if (normalized.startsWith('data:')) return attributeName === 'src' && normalized.startsWith('data:image/');
  return true;
}

function color(value: string | null): string | undefined {
  if (!value) return undefined;
  const input = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(input)) return input;
  if (/^#[0-9a-f]{3}$/.test(input)) return '#' + input.slice(1).split('').map((part) => part + part).join('');
  const rgb = input.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (!rgb) return undefined;
  return '#' + rgb.slice(1, 4).map((part) => Math.min(255, Number(part)).toString(16).padStart(2, '0')).join('');
}

function pixels(value: string | null): number | undefined {
  if (!value) return undefined;
  const match = value.trim().match(/^(-?\d+(?:\.\d+)?)(?:px)?$/i);
  return match ? Math.max(0, Number(match[1])) : undefined;
}

function padding(element: HTMLElement) {
  const style = element.style;
  const shorthand = style.padding;
  const values = shorthand ? shorthand.split(/\s+/).map(pixels) : [];
  const sides = ['top', 'right', 'bottom', 'left'] as const;
  const expanded = values.length === 1 ? [values[0], values[0], values[0], values[0]]
    : values.length === 2 ? [values[0], values[1], values[0], values[1]]
    : values.length === 3 ? [values[0], values[1], values[2], values[1]] : values;
  const result = { ...DEFAULT_PADDING };
  sides.forEach((side, index) => {
    const value = pixels(style.getPropertyValue(`padding-${side}`)) ?? expanded[index];
    if (value !== undefined) result[side] = value;
  });
  return result;
}

function textStyle(element: HTMLElement) {
  const style = element.style;
  const result: Record<string, unknown> = {};
  const textColor = color(style.color);
  const backgroundColor = color(style.backgroundColor);
  const fontSize = pixels(style.fontSize);
  const weight = style.fontWeight.toLowerCase();
  const align = style.textAlign.toLowerCase();
  if (textColor) result.color = textColor;
  if (backgroundColor) result.backgroundColor = backgroundColor;
  if (fontSize !== undefined) result.fontSize = fontSize;
  if (weight === 'bold' || Number(weight) >= 600) result.fontWeight = 'bold';
  else if (weight === 'normal' || Number(weight) > 0) result.fontWeight = 'normal';
  if (['left', 'center', 'right'].includes(align)) result.textAlign = align;
  if (style.padding || ['top', 'right', 'bottom', 'left'].some((side) => style.getPropertyValue(`padding-${side}`))) {
    result.padding = padding(element);
  }
  result.fontFamily = FONT_FAMILY;
  return result;
}

function plainText(element: Element) {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/**
 * Converts common email HTML structures into native, editable EmailBuilder blocks.
 * Table rows with 2–3 cells become ColumnsContainer blocks; unsupported markup is
 * reduced to editable text rather than retained as a single opaque Html block.
 */
export default function convertHtmlToEmailBuilderJson(value: string): TResult {
  if (!value.trim()) return { error: 'Paste HTML or choose an .html file first.' };
  if (typeof DOMParser === 'undefined') return { error: 'HTML importing is only available in a browser.' };

  const parsed = new DOMParser().parseFromString(value, 'text/html');
  if (!parsed.body) return { error: 'Could not parse this HTML document.' };

  BLOCKED_ELEMENTS.forEach((tag) => parsed.querySelectorAll(tag).forEach((element) => element.remove()));
  parsed.querySelectorAll('*').forEach((element) => {
    Array.from(element.attributes).forEach((attribute) => {
      const name = attribute.name.toLowerCase();
      if (name.startsWith('on') || name === 'srcdoc') element.removeAttribute(attribute.name);
      else if (['href', 'src', 'xlink:href', 'action', 'formaction', 'background'].includes(name)
        && !safeUrl(attribute.value, name)) element.removeAttribute(attribute.name);
    });
  });

  const configuration: TEditorConfiguration = {
    root: {
      type: 'EmailLayout',
      data: {
        backdropColor: '#F5F5F5',
        canvasColor: '#FFFFFF',
        textColor: '#262626',
        fontFamily: FONT_FAMILY,
        childrenIds: [],
      },
    },
  };
  let nextId = 0;
  const makeId = () => `imported-${++nextId}`;
  const add = (type: string, data: Record<string, unknown>) => {
    const id = makeId();
    configuration[id] = { type, data } as TEditorConfiguration[string];
    return id;
  };

  const meaningful = (element: Element) => {
    if (['style', 'head', 'title', 'meta', 'link'].includes(element.tagName.toLowerCase())) return false;
    return element.children.length > 0 || plainText(element).length > 0 || ['img', 'hr'].includes(element.tagName.toLowerCase());
  };

  const convertCell = (cell: Element): string[] => {
    const children = convertChildren(cell);
    const directText = Array.from(cell.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
    if (directText) children.unshift(add('Text', { style: textStyle(cell as HTMLElement), props: { text: directText, markdown: false } }));
    return children;
  };

  const convertChildren = (parent: Element): string[] => {
    const ids: string[] = [];
    Array.from(parent.children).forEach((child) => {
      const tag = child.tagName.toLowerCase();
      if (!meaningful(child)) return;
      if (tag === 'table') {
        const rows = Array.from(child.querySelectorAll(':scope > tbody > tr, :scope > tr, :scope > thead > tr, :scope > tfoot > tr'));
        if (rows.length) {
          rows.forEach((row) => {
            const cells = Array.from(row.children).filter((cell) => ['td', 'th'].includes(cell.tagName.toLowerCase()));
            if (cells.length >= 2 && cells.length <= 3) {
              const columns = cells.map((cell) => convertCell(cell));
              const count = columns.length as 2 | 3;
              const columnIds = [0, 1, 2].map((index) => {
                if (index >= count) return [];
                return columns[index];
              });
              const id = add('ColumnsContainer', {
                style: { backgroundColor: color((row as HTMLElement).style.backgroundColor) ?? null, padding: DEFAULT_PADDING },
                props: { columnsCount: count, columnsGap: 16, contentAlignment: 'top' },
              });
              const block = configuration[id] as { data: { props: Record<string, unknown> } };
              block.data.props = {
                ...block.data.props,
                columns: columnIds.map((childrenIds) => ({ childrenIds })),
              };
              ids.push(id);
            } else {
              cells.forEach((cell) => ids.push(...convertCell(cell)));
            }
          });
        } else {
          ids.push(...convertChildren(child));
        }
        return;
      }
      if (tag === 'img') {
        const image = child as HTMLImageElement;
        const url = image.getAttribute('src') ?? '';
        if (!url) return;
        const imageStyle = textStyle(image);
        ids.push(add('Image', {
          style: { padding: imageStyle.padding ?? DEFAULT_PADDING, backgroundColor: imageStyle.backgroundColor ?? null, textAlign: imageStyle.textAlign ?? 'center' },
          props: {
            url, alt: image.alt || '', linkHref: image.closest('a')?.getAttribute('href') ?? null,
            width: pixels(image.getAttribute('width')) ?? pixels(image.style.width),
            height: pixels(image.getAttribute('height')) ?? pixels(image.style.height),
            contentAlignment: 'middle',
          },
        }));
        return;
      }
      if (tag === 'hr') {
        ids.push(add('Divider', { style: { padding: DEFAULT_PADDING }, props: { lineColor: color((child as HTMLElement).style.borderColor) ?? '#CCCCCC', lineHeight: pixels((child as HTMLElement).style.borderTopWidth) ?? 1 } }));
        return;
      }
      if (/^h[1-3]$/.test(tag)) {
        const heading = child as HTMLElement;
        const style = textStyle(heading);
        ids.push(add('Heading', { style, props: { text: plainText(heading), level: tag } }));
        return;
      }
      if (tag === 'a' && (child.children.length === 0 || child.querySelector('img') === null) && plainText(child)) {
        const link = child as HTMLAnchorElement;
        const style = textStyle(link);
        ids.push(add('Button', {
          style: { ...style, textAlign: style.textAlign ?? 'left' },
          props: { text: plainText(link), url: link.getAttribute('href') ?? '', buttonBackgroundColor: color(link.style.backgroundColor) ?? '#4F5959', buttonTextColor: color(link.style.color) ?? '#FFFFFF', buttonStyle: 'rounded', size: 'medium' },
        }));
        return;
      }
      if (['p', 'div', 'span', 'li', 'blockquote', 'section', 'article', 'center'].includes(tag)) {
        const element = child as HTMLElement;
        const nested = convertChildren(element);
        const directText = Array.from(element.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => node.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
        if (directText) nested.unshift(add('Text', { style: textStyle(element), props: { text: directText, markdown: false } }));
        if (nested.length) ids.push(...nested);
        else if (plainText(element)) ids.push(add('Text', { style: textStyle(element), props: { text: plainText(element), markdown: false } }));
        return;
      }
      if (['strong', 'b', 'em', 'i', 'u', 'small'].includes(tag)) {
        const text = plainText(child);
        if (text) ids.push(add('Text', { style: textStyle(child as HTMLElement), props: { text, markdown: false } }));
        return;
      }
      const nested = convertChildren(child);
      if (nested.length) ids.push(...nested);
      else if (plainText(child)) ids.push(add('Text', { style: textStyle(child as HTMLElement), props: { text: plainText(child), markdown: false } }));
    });
    return ids;
  };

  const rootChildren = convertChildren(parsed.body);
  (configuration.root.data as { childrenIds: string[] }).childrenIds = rootChildren;
  if (!rootChildren.length) {
    return { error: 'No editable email content was found in the supplied HTML.' };
  }

  const result = EditorConfigurationSchema.safeParse(configuration);
  if (!result.success) return { error: 'The HTML could not be converted into a valid EmailBuilder document.' };
  return { data: result.data };
}
