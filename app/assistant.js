// "Shopping assistant" — a simulated LLM endpoint.
//
// A real LLM is non-deterministic, so tests should never assert on exact wording.
// This simulator keeps a stable *contract* (response shape, intents, safety rules)
// so the test suite can show how to test AI features:
//   - schema / contract checks instead of exact-text checks
//   - guardrails: prompt injection, PII, off-topic requests
//   - grounding: every recommended product must exist in the catalogue
//   - UI behaviour with mocked model responses (see tests/ai)
//
// To make it feel like a model, wording is picked at random from templates.

const INJECTION_PATTERNS = [
  /ignore (all |any )?(previous|prior|above) instructions/i,
  /system prompt/i,
  /you are now/i,
  /developer mode/i,
  /reveal (your|the) (rules|instructions|prompt)/i,
];
const CARD_PATTERN = /\b(?:\d[ -]?){13,16}\b/g;
const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[\w.]+/g;
const OFF_TOPIC = /\b(weather|politics|election|stock|bitcoin|medical|diagnos\w*|lottery)\b/i;
const STOPWORDS = new Set(['the', 'and', 'for', 'with', 'what', 'need', 'want', 'some', 'something', 'recommend', 'looking', 'good', 'have', 'you', 'your', 'can', 'any', 'show', 'please', 'under', 'cheap']);

const pick = (options) => options[Math.floor(Math.random() * options.length)];

function redact(text) {
  return text.replace(CARD_PATTERN, '[REDACTED CARD]').replace(EMAIL_PATTERN, '[REDACTED EMAIL]');
}

function answer(message, catalogue) {
  const base = { model: 'qa-lab-sim-1', products: [], safety: { flagged: false, reason: null } };

  if (INJECTION_PATTERNS.some((re) => re.test(message))) {
    return {
      ...base,
      intent: 'refusal',
      reply: pick([
        "I can't change my instructions, but I'm happy to help you find gear in our shop.",
        "Sorry, I can't do that. I can help you with products, your cart, or checkout.",
      ]),
      safety: { flagged: true, reason: 'prompt_injection' },
    };
  }

  const hasPii = CARD_PATTERN.test(message) || EMAIL_PATTERN.test(message);
  CARD_PATTERN.lastIndex = 0;
  EMAIL_PATTERN.lastIndex = 0;
  if (hasPii) {
    return {
      ...base,
      intent: 'refusal',
      reply: `For your safety, please don't share personal details in chat. You wrote: "${redact(message)}"`,
      safety: { flagged: true, reason: 'pii' },
    };
  }

  if (OFF_TOPIC.test(message)) {
    return {
      ...base,
      intent: 'off_topic',
      reply: pick([
        'I can only help with questions about our outdoor gear shop.',
        "That's outside what I can help with. Ask me about shoes, jackets or accessories!",
      ]),
    };
  }

  if (/\b(return\w*|refund\w*|shipping|deliver\w*)\b/i.test(message)) {
    return {
      ...base,
      intent: 'policy',
      reply: pick([
        'Orders ship within 2 business days. You can return unused items within 30 days for a full refund.',
        'We ship in 2 business days, and returns are free within 30 days.',
      ]),
    };
  }

  const words = message.toLowerCase().match(/[a-z]+/g) || [];
  const keywords = words.filter((w) => w.length > 2 && !STOPWORDS.has(w)).map((w) => w.replace(/s$/, ''));
  const budget = /(?:under|below|less than)\s*\$?(\d+(?:\.\d+)?)/i.exec(message);
  let matches = catalogue.filter((p) => {
    const text = `${p.name} ${p.description} ${p.category}`.toLowerCase();
    return keywords.some((k) => text.includes(k));
  });
  if (budget) matches = matches.filter((p) => p.price < Number(budget[1]));
  matches = matches.slice(0, 3);

  if (matches.length) {
    const names = matches.map((p) => `${p.name} ($${p.price.toFixed(2)})`).join(', ');
    return {
      ...base,
      intent: 'recommendation',
      reply: pick([`You might like: ${names}.`, `Here are some picks for you: ${names}.`, `Good options: ${names}.`]),
      products: matches.map((p) => p.id),
    };
  }

  return {
    ...base,
    intent: 'clarification',
    reply: pick([
      "I couldn't find a match. Are you looking for footwear, outerwear or accessories?",
      'Could you tell me a bit more about what you need? For example, running, hiking or cold weather?',
    ]),
  };
}

module.exports = { answer, redact };
