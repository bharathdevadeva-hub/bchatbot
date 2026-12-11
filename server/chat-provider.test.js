import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCurrentTimeAnswer,
  getChatCompletionOptions,
  getChatProviderConfig,
  getCasualGreetingAnswer,
  isCurrentTimeQuestion,
  normalizeChatHistory,
  parseChatCompletionContent,
} from './chat-provider.js';

test('prefers NVIDIA NIM when its key is configured', () => {
  const config = getChatProviderConfig({
    NVIDIA_API_KEY: ' nvidia-test-key ',
    OPENROUTER_API_KEY: 'openrouter-test-key',
  });

  assert.deepEqual(config, {
    name: 'NVIDIA NIM',
    apiKey: 'nvidia-test-key',
    url: 'https://integrate.api.nvidia.com/v1/chat/completions',
    model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    provider: 'nvidia',
  });
});

test('allows overriding the NVIDIA model', () => {
  const config = getChatProviderConfig({
    NVIDIA_API_KEY: 'nvidia-test-key',
    NVIDIA_MODEL: 'custom/model',
  });

  assert.equal(config.model, 'custom/model');
});

test('preserves the OpenRouter fallback when NVIDIA is not configured', () => {
  const config = getChatProviderConfig({
    OPENROUTER_API_KEY: 'openrouter-test-key',
    OPENROUTER_MODEL: 'custom/openrouter-model',
  });

  assert.equal(config.name, 'OpenRouter');
  assert.equal(config.url, 'https://openrouter.ai/api/v1/chat/completions');
  assert.equal(config.model, 'custom/openrouter-model');
  assert.equal(config.provider, 'openrouter');
});

test('returns no provider when no API key is configured', () => {
  assert.equal(getChatProviderConfig({}), null);
});

test('normalizes the most recent conversational history turns', () => {
  const history = Array.from({ length: 12 }, (_, index) => ({
    role: index % 2 === 0 ? 'user' : 'assistant',
    content: ` turn ${index} `,
  }));

  assert.deepEqual(normalizeChatHistory(history), history.slice(-10).map(({ role, content }) => ({
    role,
    content: content.trim(),
  })));
});

test('rejects malformed or oversized conversation history', () => {
  assert.throws(() => normalizeChatHistory('not an array'), /must be an array/);
  assert.throws(() => normalizeChatHistory([{ role: 'system', content: 'No' }]), /unsupported role/);
  assert.throws(() => normalizeChatHistory([{ role: 'user', content: ' ' }]), /must contain text/);
  assert.throws(() => normalizeChatHistory([{ role: 'assistant', content: 'x'.repeat(4001) }]), /4000 characters/);
});

test('recognizes direct current-time questions', () => {
  assert.equal(isCurrentTimeQuestion('time now'), true);
  assert.equal(isCurrentTimeQuestion('What time is it?'), true);
  assert.equal(isCurrentTimeQuestion("What's the current time?"), true);
  assert.equal(isCurrentTimeQuestion('What is time management?'), false);
  assert.equal(isCurrentTimeQuestion('How much time is left in the semester?'), false);
});

test('answers standalone greetings without requiring an AI provider', () => {
  assert.equal(getCasualGreetingAnswer(' Hlo! ', 'English'), 'Hello! How can I help you with your college today?');
  assert.equal(getCasualGreetingAnswer('hi', 'Telugu'), 'నమస్కారం! మీ కళాశాల గురించి ఎలా సహాయం చేయగలను?');
  assert.equal(getCasualGreetingAnswer('hi, how do I apply?', 'English'), null);
});

test('formats current time in the requested timezone', () => {
  const now = new Date('2026-12-05T15:43:00.000Z');

  assert.equal(
    formatCurrentTimeAnswer('Asia/Kolkata', now),
    'The current time in Asia/Kolkata is 9:13:00 PM GMT+5:30.',
  );
});

test('disables Nemotron thinking and omits unsupported JSON response format', () => {
  assert.deepEqual(getChatCompletionOptions('nvidia'), {
    temperature: 1,
    max_tokens: 2048,
    chat_template_kwargs: { enable_thinking: false },
  });
});

test('keeps OpenRouter JSON mode and existing generation limits', () => {
  assert.deepEqual(getChatCompletionOptions('openrouter'), {
    response_format: { type: 'json_object' },
    temperature: 0.2,
    max_tokens: 1000,
  });
});

test('parses JSON wrapped in a Markdown code fence', () => {
  assert.deepEqual(
    parseChatCompletionContent('```json\n{"answer":"Hello"}\n```'),
    { answer: 'Hello' },
  );
});

test('parses an unfenced JSON response', () => {
  assert.deepEqual(parseChatCompletionContent('{"answer":"Hello"}'), { answer: 'Hello' });
});

test('accepts a plain-text NIM response as the answer', () => {
  assert.deepEqual(
    parseChatCompletionContent('I found the requested information in the available sources.'),
    { answer: 'I found the requested information in the available sources.' },
  );
});
