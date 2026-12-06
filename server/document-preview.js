import mammoth from 'mammoth';
import sanitizeHtml from 'sanitize-html';

const SAFE_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/bmp',
]);

const SANITIZE_OPTIONS = {
  allowedTags: [
    'a', 'blockquote', 'br', 'div', 'em', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'hr', 'i', 'img', 'li', 'ol', 'p', 's', 'span', 'strong', 'sub', 'sup',
    'table', 'tbody', 'td', 'th', 'thead', 'tr', 'u', 'ul',
  ],
  allowedAttributes: {
    a: ['href', 'title'],
    img: ['alt', 'height', 'src', 'title', 'width'],
    td: ['colspan', 'rowspan'],
    th: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['http', 'https', 'mailto', 'data'],
  allowedSchemesByTag: {
    a: ['http', 'https', 'mailto'],
    img: ['data'],
  },
  transformTags: {
    img: (_tagName, attributes) => {
      const source = attributes.src || '';
      if (/^data:image\/(?:png|jpeg|gif|webp|bmp);base64,[a-z0-9+/]*={0,2}$/i.test(source)) {
        return { tagName: 'img', attribs: attributes };
      }

      const { src: _source, ...safeAttributes } = attributes;
      return {
        tagName: 'img',
        attribs: { ...safeAttributes, alt: attributes.alt || 'Image preview unavailable' },
      };
    },
  },
};

export function sanitizeDocxHtml(html) {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

export async function renderDocxHtml(buffer) {
  const result = await mammoth.convertToHtml({ buffer }, {
    convertImage: mammoth.images.imgElement((image) => image.read('base64').then((imageBuffer) => {
      if (!SAFE_IMAGE_TYPES.has(image.contentType)) {
        return { alt: 'Image preview unavailable' };
      }
      return { src: `data:${image.contentType};base64,${imageBuffer}` };
    })),
  });
  return sanitizeDocxHtml(result.value);
}
