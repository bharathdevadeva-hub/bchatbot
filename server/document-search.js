import { createHash } from 'node:crypto';
import path from 'node:path';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { createWorker } from 'tesseract.js';

const NVIDIA_EMBEDDINGS_URL = 'https://integrate.api.nvidia.com/v1/embeddings';
const OPENROUTER_EMBEDDINGS_URL = 'https://openrouter.ai/api/v1/embeddings';
const DEFAULT_NVIDIA_EMBEDDING_MODEL = 'nvidia/nemotron-3.5-embed-1b';
const DEFAULT_OPENROUTER_EMBEDDING_MODEL = 'openai/text-embedding-3-small';
const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 180;
const EMBEDDING_BATCH_SIZE = 32;
const OCR_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/bmp']);

export function getEmbeddingProviderConfig(environment = process.env, provider) {
  const selectedProvider = provider || (environment.NVIDIA_API_KEY?.trim() ? 'nvidia' : 'openrouter');

  if (selectedProvider === 'nvidia') {
    const apiKey = environment.NVIDIA_API_KEY?.trim();
    return apiKey
      ? {
          provider: 'nvidia',
          apiKey,
          url: NVIDIA_EMBEDDINGS_URL,
          model: environment.NVIDIA_EMBEDDING_MODEL?.trim() || DEFAULT_NVIDIA_EMBEDDING_MODEL,
        }
      : null;
  }

  if (selectedProvider === 'openrouter') {
    const apiKey = environment.OPENROUTER_API_KEY?.trim();
    return apiKey
      ? {
          provider: 'openrouter',
          apiKey,
          url: OPENROUTER_EMBEDDINGS_URL,
          model: environment.OPENROUTER_EMBEDDING_MODEL?.trim() || DEFAULT_OPENROUTER_EMBEDDING_MODEL,
        }
      : null;
  }

  return null;
}

export async function extractDocumentText(file) {
  const extension = path.extname(file.originalname).toLowerCase();

  if (extension === '.txt') {
    return file.buffer.toString('utf8');
  }

  if (extension === '.docx') {
    const result = await mammoth.extractRawText({ buffer: file.buffer });
    const imageText = await extractDocxImageText(file.buffer);
    return [result.value, imageText].filter(Boolean).join('\n\n');
  }

  if (extension === '.pdf') {
    const parser = new PDFParse({ data: file.buffer });
    try {
      const result = await parser.getText();
      return result.text;
    } finally {
      await parser.destroy();
    }
  }

  throw new Error('Only PDF, DOCX, and TXT documents are supported.');
}

async function extractDocxImageText(buffer) {
  const images = [];
  const seenImages = new Set();
  await mammoth.convertToHtml({ buffer }, {
    convertImage: mammoth.images.imgElement(async (image) => {
      if (!OCR_IMAGE_TYPES.has(image.contentType)) return { alt: 'Unsupported image format' };

      const base64 = await image.read('base64');
      const imageBuffer = Buffer.from(base64, 'base64');
      const imageHash = createHash('sha256').update(imageBuffer).digest('hex');
      if (!seenImages.has(imageHash)) {
        seenImages.add(imageHash);
        images.push(imageBuffer);
      }
      return { src: `data:${image.contentType};base64,${base64}` };
    }),
  });
  if (images.length === 0) return '';

  const workers = [];
  try {
    const workerCount = Math.min(4, images.length);
    for (let index = 0; index < workerCount; index += 1) workers.push(await createWorker('eng'));

    const extractedText = new Array(images.length);
    let nextImageIndex = 0;
    await Promise.all(workers.map(async (worker) => {
      while (nextImageIndex < images.length) {
        const index = nextImageIndex;
        nextImageIndex += 1;
        const result = await worker.recognize(images[index]);
        extractedText[index] = result.data.text.trim();
      }
    }));

    return extractedText
      .map((text, index) => text && `[Text from embedded image ${index + 1}]\n${text}`)
      .filter(Boolean)
      .join('\n\n');
  } catch (error) {
    throw new Error('Could not read text from embedded images. Check OCR setup and retry the document upload.', { cause: error });
  } finally {
    await Promise.all(workers.map((worker) => worker.terminate()));
  }
}

export function chunkDocumentText(text) {
  const normalized = text
    .replace(/\r\n?/g, '\n')
    .replace(/[\t ]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + CHUNK_SIZE, normalized.length);
    if (end < normalized.length) {
      const boundary = normalized.lastIndexOf(' ', end);
      if (boundary > start + CHUNK_SIZE * 0.6) end = boundary;
    }

    const chunk = normalized.slice(start, end).trim();
    if (chunk) chunks.push(chunk);
    if (end >= normalized.length) break;
    start = Math.max(end - CHUNK_OVERLAP, start + 1);
  }

  return chunks;
}

export async function embedTexts(texts, providerConfig, inputType = 'passage') {
  if (!providerConfig?.apiKey) throw new Error('The configured embedding provider has no API key.');

  const embeddings = [];
  for (let offset = 0; offset < texts.length; offset += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(offset, offset + EMBEDDING_BATCH_SIZE);
    const requestBody = {
      model: providerConfig.model,
      input: batch,
      encoding_format: 'float',
    };
    if (providerConfig.provider === 'nvidia') {
      requestBody.input_type = inputType;
      requestBody.modality = 'text';
      requestBody.truncate = 'END';
    }

    const response = await fetch(providerConfig.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${providerConfig.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const providerMessage = payload.error?.message || payload.detail || `Embedding request failed (${response.status}).`;
      if (providerConfig.provider === 'nvidia') {
        throw new Error(`NVIDIA NIM embedding request failed (${response.status}): ${providerMessage}`);
      }

      const message = /user not found/i.test(providerMessage)
        ? 'OpenRouter could not identify the configured account. Update OPENROUTER_API_KEY in the project-root .env file.'
        : providerMessage;
      throw new Error(message);
    }

    const batchEmbeddings = [...(payload.data || [])]
      .sort((a, b) => a.index - b.index)
      .map((item) => item.embedding);
    if (batchEmbeddings.length !== batch.length || batchEmbeddings.some((vector) => !Array.isArray(vector))) {
      throw new Error(`${providerConfig.provider === 'nvidia' ? 'NVIDIA NIM' : 'OpenRouter'} returned an invalid embeddings response.`);
    }
    embeddings.push(...batchEmbeddings);
  }

  return embeddings;
}

export function cosineSimilarity(left, right) {
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length || left.length === 0) return 0;

  let dotProduct = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dotProduct += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }

  if (!leftMagnitude || !rightMagnitude) return 0;
  return dotProduct / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude));
}

export function rankDocumentChunks(queryEmbedding, chunks, documents, limit = 8) {
  const documentsById = new Map(documents.map((document) => [String(document._id), document]));

  return chunks
    .map((chunk) => {
      const document = documentsById.get(String(chunk.documentId));
      if (!document) return null;
      return {
        documentId: String(chunk.documentId),
        documentName: document.name,
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
        score: cosineSimilarity(queryEmbedding, chunk.embedding),
      };
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

export function selectRequestedDocuments(question, documents) {
  const normalize = (value) => value.toLowerCase().replace(/[._-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const normalizedQuestion = normalize(question);
  const exactMatches = documents.filter((document) => normalizedQuestion.includes(normalize(document.name)));
  if (exactMatches.length > 0) return exactMatches;

  const mentionsFileExtension = /\.(?:pdf|docx|txt)\b/i.test(question);
  const stemMatches = documents.filter((document) => {
    const stem = normalize(document.name.replace(/\.[^.]+$/, ''));
    return stem && normalizedQuestion.includes(stem);
  });
  if (stemMatches.length > 0) return stemMatches;
  return mentionsFileExtension ? [] : null;
}

export function isNamedDocumentSummaryRequest(question) {
  return /\b(?:summari[sz]e|overview)\b.*\.(?:pdf|docx|txt)\b/i.test(question);
}

export function selectWholeDocumentContext(question, matches, chunks, characterLimit = 120000) {
  const asksAboutNamedDocument = isNamedDocumentSummaryRequest(question);
  const asksAboutMaterial = [
    /\b(?:unit|module|chapter|section)\b/i,
    /\b(?:this|that|uploaded)\s+(?:course\s+)?(?:material|document|file)\b/i,
    /\b(?:what is this|explain this|summari[sz]e this|tell me about this)\b/i,
  ].some((pattern) => pattern.test(question)) || asksAboutNamedDocument;
  if (!asksAboutMaterial || (matches.length === 0 && !asksAboutNamedDocument)) return [];

  const documentIds = [...new Set((matches.length > 0 ? matches : chunks).map((item) => item.documentId))];
  const context = [];
  let contextCharacters = 0;
  for (const documentId of documentIds) {
    const documentChunks = chunks
      .filter((chunk) => chunk.documentId === documentId)
      .sort((left, right) => left.chunkIndex - right.chunkIndex);
    const documentCharacters = documentChunks.reduce((total, chunk) => total + chunk.text.length, 0);
    if (contextCharacters + documentCharacters <= characterLimit) {
      context.push(...documentChunks);
      contextCharacters += documentCharacters;
      continue;
    }

    if (context.length > 0) break;
    const chunksByIndex = new Map(documentChunks.map((chunk) => [chunk.chunkIndex, chunk]));
    const selectedIndexes = new Set();
    for (const match of matches.filter((item) => item.documentId === documentId)) {
      for (let offset = -1; offset <= 1; offset += 1) {
        const index = match.chunkIndex + offset;
        if (chunksByIndex.has(index)) selectedIndexes.add(index);
      }
    }
    for (const index of [...selectedIndexes].sort((left, right) => left - right)) {
      const chunk = chunksByIndex.get(index);
      if (contextCharacters + chunk.text.length > characterLimit) break;
      context.push(chunk);
      contextCharacters += chunk.text.length;
    }
    break;
  }
  return context;
}