import assert from 'node:assert/strict';
import test from 'node:test';
import {
  chunkDocumentText,
  cosineSimilarity,
  embedTexts,
  extractDocumentText,
  getEmbeddingProviderConfig,
  isNamedDocumentSummaryRequest,
  rankDocumentChunks,
  selectRequestedDocuments,
  selectWholeDocumentContext,
} from './document-search.js';

test('extracts plain text uploads', async () => {
  const text = await extractDocumentText({ originalname: 'notice.txt', buffer: Buffer.from('Exam fee due Friday.') });
  assert.equal(text, 'Exam fee due Friday.');
});

test('chunks long text with bounded overlapping passages', () => {
  const source = Array.from({ length: 500 }, (_, index) => `policyword${index}`).join(' ');
  const chunks = chunkDocumentText(source);

  assert(chunks.length > 1);
  assert(chunks.every((chunk) => chunk.length <= 1200));
  const firstTail = chunks[0].split(' ').slice(-12);
  const secondWords = new Set(chunks[1].split(' '));
  assert(firstTail.some((word) => secondWords.has(word)));
});

test('calculates cosine similarity and ranks passages with their sources', () => {
  assert.equal(cosineSimilarity([1, 0], [1, 0]), 1);
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([1], [1, 0]), 0);

  const results = rankDocumentChunks(
    [1, 0],
    [
      { documentId: 'doc-a', chunkIndex: 0, text: 'Low match', embedding: [0, 1] },
      { documentId: 'doc-b', chunkIndex: 1, text: 'Best match', embedding: [1, 0] },
    ],
    [
      { _id: 'doc-a', name: 'schedule.pdf' },
      { _id: 'doc-b', name: 'handbook.docx' },
    ],
    1,
  );

  assert.equal(results.length, 1);
  assert.equal(results[0].text, 'Best match');
  assert.equal(results[0].documentName, 'handbook.docx');
});

test('scopes requests naming an uploaded file to that document', () => {
  const documents = [
    { _id: 'doc-a', name: 'OS CD Lab Manual.docx' },
    { _id: 'doc-b', name: 'SE U4,U5.pdf' },
  ];

  assert.deepEqual(
    selectRequestedDocuments('Summarize os cd lab manual.docx', documents),
    [documents[0]],
  );
  assert.deepEqual(
    selectRequestedDocuments('Summarize missing lab manual.docx', documents),
    [],
  );
  assert.equal(selectRequestedDocuments('Explain the main topics', documents), null);
});

test('uses the full selected material for unit and chapter explanations', () => {
  const chunks = [
    { documentId: 'doc-a', documentName: 'course.docx', chunkIndex: 1, text: 'Second section' },
    { documentId: 'doc-b', documentName: 'calendar.pdf', chunkIndex: 0, text: 'Exam dates' },
    { documentId: 'doc-a', documentName: 'course.docx', chunkIndex: 0, text: 'First section' },
  ];
  const matches = [{ documentId: 'doc-a', chunkIndex: 0, score: 0.12 }];

  const context = selectWholeDocumentContext('Explain the 3rd unit in this material', matches, chunks);

  assert.deepEqual(context.map((chunk) => chunk.text), ['First section', 'Second section']);
});

test('uses the full named document for filename summary requests', () => {
  const chunks = [
    { documentId: 'doc-a', documentName: 'course.docx', chunkIndex: 1, text: 'Second section' },
    { documentId: 'doc-a', documentName: 'course.docx', chunkIndex: 0, text: 'First section' },
  ];

  const context = selectWholeDocumentContext(
    'Summarize course.docx',
    [{ documentId: 'doc-a', chunkIndex: 0, score: 0.4 }],
    chunks,
  );

  assert.deepEqual(context.map((chunk) => chunk.text), ['First section', 'Second section']);
});

test('uses the named document when semantic search has no matching chunks', () => {
  const chunks = [
    { documentId: 'doc-a', documentName: 'course.docx', chunkIndex: 0, text: 'Document content' },
  ];

  assert.equal(isNamedDocumentSummaryRequest('Summarize course.docx'), true);
  assert.deepEqual(
    selectWholeDocumentContext('Summarize course.docx', [], chunks),
    chunks,
  );
});

test('does not expand ordinary questions to whole documents', () => {
  const matches = [{ documentId: 'doc-a', chunkIndex: 2, text: 'Relevant passage' }];

  assert.deepEqual(selectWholeDocumentContext('What is a callback?', matches, matches), []);
});

test('sends embedding batches to OpenRouter and preserves input order', async (context) => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  const urls = [];
  globalThis.fetch = async (url, options) => {
    urls.push(url);
    const request = JSON.parse(options.body);
    requests.push(request);
    return Response.json({
      data: request.input.map((_, index) => ({ index, embedding: [index + 1, 0] })),
    });
  };
  context.after(() => { globalThis.fetch = originalFetch; });

  const providerConfig = getEmbeddingProviderConfig({ OPENROUTER_API_KEY: 'test-key' });
  const result = await embedTexts(['first text', 'second text'], providerConfig, 'passage');

  assert.equal(requests.length, 1);
  assert.equal(urls[0], 'https://openrouter.ai/api/v1/embeddings');
  assert.equal(requests[0].input[0], 'first text');
  assert.deepEqual(result, [[1, 0], [2, 0]]);
});

test('prefers NVIDIA NIM embeddings when its key is configured', () => {
  assert.deepEqual(
    getEmbeddingProviderConfig({
      NVIDIA_API_KEY: ' nvidia-test-key ',
      OPENROUTER_API_KEY: 'openrouter-test-key',
    }),
    {
      provider: 'nvidia',
      apiKey: 'nvidia-test-key',
      url: 'https://integrate.api.nvidia.com/v1/embeddings',
      model: 'nvidia/nemotron-3.5-embed-1b',
    },
  );
});

test('uses NVIDIA query and passage modes for embedding requests', async (context) => {
  const originalFetch = globalThis.fetch;
  const requests = [];
  globalThis.fetch = async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return Response.json({
      data: requests.at(-1).input.map((_, index) => ({ index, embedding: [index + 1, 0] })),
    });
  };
  context.after(() => { globalThis.fetch = originalFetch; });

  const config = getEmbeddingProviderConfig({ NVIDIA_API_KEY: 'nvidia-test-key' });
  const passageEmbeddings = await embedTexts(['document text'], config, 'passage');
  const queryEmbeddings = await embedTexts(['search question'], config, 'query');

  assert.deepEqual(passageEmbeddings, [[1, 0]]);
  assert.deepEqual(queryEmbeddings, [[1, 0]]);
  assert.equal(requests[0].input_type, 'passage');
  assert.equal(requests[1].input_type, 'query');
  assert.equal(requests[0].model, 'nvidia/nemotron-3.5-embed-1b');
  assert.equal(requests[0].modality, 'text');
  assert.equal(requests[0].truncate, 'END');
});

test('translates OpenRouter account errors into a useful setup message', async (context) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ error: { message: 'User not found.' } }, { status: 401 });
  context.after(() => { globalThis.fetch = originalFetch; });

  await assert.rejects(
    embedTexts(['search text'], getEmbeddingProviderConfig({ OPENROUTER_API_KEY: 'invalid-key' })),
    /Update OPENROUTER_API_KEY/,
  );
});

test('reports NVIDIA embedding authorization errors without fallback', async (context) => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => Response.json({ detail: 'Unauthorized access' }, { status: 401 });
  context.after(() => { globalThis.fetch = originalFetch; });

  await assert.rejects(
    embedTexts(['document text'], getEmbeddingProviderConfig({ NVIDIA_API_KEY: 'nvidia-test-key' })),
    /NVIDIA NIM embedding request failed \(401\): Unauthorized access/,
  );
});