const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const STRUCTURAL_ATTRS = new Set([
  'href',
  'src',
  'alt',
  'title',
  'target',
  'rel',
  'width',
  'height',
  'role',
  'lang',
]);

const MOODLE_DISALLOWED_ELEMENTS = new Set([
  'script',
  'iframe',
  'object',
  'embed',
  'form',
  'input',
  'button',
  'textarea',
  'select',
  'option',
  'svg',
  'canvas',
]);

interface FormatOptions {
  moodleSafe?: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeAttribute(value: string): string {
  return escapeHtml(value).replace(/"/g, '&quot;');
}

function attrPriority(name: string): number {
  if (STRUCTURAL_ATTRS.has(name) || name.startsWith('aria-')) return 0;
  if (name === 'style') return 1;
  if (name.startsWith('data-')) return 2;
  return 3;
}

function sortAttributes(attributes: NamedNodeMap): Attr[] {
  return Array.from(attributes).sort((left, right) => {
    const priorityDelta = attrPriority(left.name) - attrPriority(right.name);
    if (priorityDelta !== 0) return priorityDelta;
    return left.name.localeCompare(right.name);
  });
}

function serializeAttributes(element: Element): string {
  const attrs = sortAttributes(element.attributes)
    .map((attr) => `${attr.name}="${escapeAttribute(attr.value)}"`)
    .join(' ');

  return attrs ? ` ${attrs}` : '';
}

function hasElementChildren(element: Element): boolean {
  return Array.from(element.childNodes).some((node) => node.nodeType === Node.ELEMENT_NODE);
}

function serializeNode(node: Node, depth: number): string {
  const indent = '  '.repeat(depth);

  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? '';
    return text.trim() ? `${indent}${escapeHtml(text.trim())}` : '';
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();
  const attrs = serializeAttributes(element);

  if (VOID_ELEMENTS.has(tagName)) {
    return `${indent}<${tagName}${attrs}>`;
  }

  if (!element.childNodes.length) {
    return `${indent}<${tagName}${attrs}></${tagName}>`;
  }

  if (!hasElementChildren(element)) {
    return `${indent}<${tagName}${attrs}>${escapeHtml(element.textContent ?? '')}</${tagName}>`;
  }

  const children = Array.from(element.childNodes)
    .map((child) => serializeNode(child, depth + 1))
    .filter(Boolean)
    .join('\n');

  return `${indent}<${tagName}${attrs}>\n${children}\n${indent}</${tagName}>`;
}

function isUnsafeUrl(value: string): boolean {
  return value.trim().toLowerCase().startsWith('javascript:');
}

function sanitizeMoodleNode(node: Node): void {
  if (node.nodeType !== Node.ELEMENT_NODE) return;

  const element = node as Element;
  const tagName = element.tagName.toLowerCase();

  if (MOODLE_DISALLOWED_ELEMENTS.has(tagName)) {
    element.remove();
    return;
  }

  Array.from(element.attributes).forEach((attr) => {
    const name = attr.name.toLowerCase();
    if (name.startsWith('on') || ((name === 'href' || name === 'src') && isUnsafeUrl(attr.value))) {
      element.removeAttribute(attr.name);
    }
  });

  Array.from(element.childNodes).forEach(sanitizeMoodleNode);
}

function sanitizeMoodleTree(root: ParentNode): void {
  Array.from(root.childNodes).forEach(sanitizeMoodleNode);
}

export function formatHtmlFragment(html: string, options: FormatOptions = {}): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html');
  if (options.moodleSafe) sanitizeMoodleTree(doc.body);

  return Array.from(doc.body.childNodes)
    .map((node) => serializeNode(node, 0))
    .filter(Boolean)
    .join('\n');
}

export function formatHtmlDocument(html: string, options: FormatOptions = {}): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  if (options.moodleSafe) sanitizeMoodleTree(doc.body);
  const documentHtml = serializeNode(doc.documentElement, 0);

  return `<!DOCTYPE html>\n${documentHtml}`;
}
