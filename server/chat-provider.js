const NVIDIA_CHAT_COMPLETIONS_URL = 'https://integrate.api.nvidia.com/v1/chat/completions';
const OPENROUTER_CHAT_COMPLETIONS_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MAX_CHAT_HISTORY_MESSAGES = 10;
const MAX_CHAT_HISTORY_MESSAGE_LENGTH = 4000;

export function isCurrentTimeQuestion(question) {
  const normalizedQuestion = question.trim().replace(/[?.!,]+$/, '').replace(/\s+/g, ' ');
  return /^(?:please\s+)?(?:what\s+time\s+is\s+it(?:\s+now)?|what(?:'s| is)\s+(?:the\s+)?(?:current\s+)?time(?:\s+now)?|(?:the\s+)?current\s+time|time\s+(?:right\s+)?now|tell\s+me\s+(?:the\s+)?(?:current\s+)?time(?:\s+now)?|can\s+you\s+tell\s+me\s+(?:the\s+)?(?:current\s+)?time(?:\s+now)?)(?:\s+please)?$/i.test(normalizedQuestion);
}

export function getCasualGreetingAnswer(question, language) {
  const normalizedQuestion = question.trim().replace(/[.!?,]+$/, '').replace(/\s+/g, ' ').toLowerCase();
  if (!/^(?:hi+|hlo|hello|hey+|good morning|good afternoon|good evening|namaste)$/.test(normalizedQuestion)) {
    return null;
  }

  if (language === 'Telugu') return 'నమస్కారం! మీ కళాశాల గురించి ఎలా సహాయం చేయగలను?';
  if (language === 'Hindi') return 'नमस्ते! मैं आपके कॉलेज से जुड़े सवालों में कैसे मदद कर सकता हूँ?';
  return 'Hello! How can I help you with your college today?';
}

export function formatCurrentTimeAnswer(timeZone, now = new Date()) {
  const formattedTime = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'short',
  }).format(now);
  return `The current time in ${timeZone} is ${formattedTime}.`;
}

export function normalizeChatHistory(history) {
  if (history === undefined) return [];
  if (!Array.isArray(history)) throw new TypeError('Conversation history must be an array.');

  return history.slice(-MAX_CHAT_HISTORY_MESSAGES).map((message) => {
    if (!message || !['user', 'assistant'].includes(message.role)) {
      throw new TypeError('Conversation history contains an unsupported role.');
    }
    if (typeof message.content !== 'string' || !message.content.trim()) {
      throw new TypeError('Conversation history messages must contain text.');
    }
    if (message.content.length > MAX_CHAT_HISTORY_MESSAGE_LENGTH) {
      throw new RangeError('Conversation history messages must be 4000 characters or fewer.');
    }
    return { role: message.role, content: message.content.trim() };
  });
}

export function getChatProviderConfig(environment = process.env) {
  const nvidiaApiKey = environment.NVIDIA_API_KEY?.trim();
  if (nvidiaApiKey) {
    return {
      name: 'NVIDIA NIM',
      apiKey: nvidiaApiKey,
      url: NVIDIA_CHAT_COMPLETIONS_URL,
      model: environment.NVIDIA_MODEL?.trim() || 'nvidia/nemotron-3.5-lightning-30b-a3b',
      provider: 'nvidia',
    };
  }

  const openRouterApiKey = environment.OPENROUTER_API_KEY?.trim();
  if (openRouterApiKey) {
    return {
      name: 'OpenRouter',
      apiKey: openRouterApiKey,
      url: OPENROUTER_CHAT_COMPLETIONS_URL,
      model: environment.OPENROUTER_MODEL?.trim() || 'google/gemini-2.5-flash',
      provider: 'openrouter',
    };
  }

  return null;
}

export function getChatCompletionOptions(provider) {
  if (provider === 'nvidia') {
    return {
      temperature: 1,
      max_tokens: 2048,
      chat_template_kwargs: { enable_thinking: false },
    };
  }

  return {
    response_format: { type: 'json_object' },
    temperature: 0.2,
    max_tokens: 1000,
  };
}

export function parseChatCompletionContent(content) {
  const trimmedContent = content.trim();
  const fencedJson = trimmedContent.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fencedJson ? fencedJson[1] : trimmedContent;

  if (!candidate.startsWith('{') && !candidate.startsWith('[')) {
    return { answer: candidate };
  }

  const result = JSON.parse(candidate);
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new SyntaxError('Expected a JSON object.');
  }
  return result;
}
