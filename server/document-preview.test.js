import assert from 'node:assert/strict';
import test from 'node:test';
import { sanitizeDocxHtml } from './document-preview.js';

test('preserves embedded image data while removing active document markup', () => {
  const html = sanitizeDocxHtml(
    '<p>Course notes</p><script>alert(1)</script><img src="data:image/png;base64,AAAA" onerror="alert(1)">',
  );

  assert.match(html, /<p>Course notes<\/p>/);
  assert.match(html, /<img src="data:image\/png;base64,AAAA"/);
  assert.doesNotMatch(html, /script|onerror|alert/);
});

test('removes unsafe image sources and scriptable links', () => {
  const html = sanitizeDocxHtml(
    '<img src="data:text/html;base64,AAAA"><a href="javascript:alert(1)">Open</a>',
  );

  assert.match(html, /Image preview unavailable/);
  assert.doesNotMatch(html, /data:text\/html|javascript:|alert/);
});
