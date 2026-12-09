/**
 * Filtro de ruído da transcrição.
 *
 * Em trechos de silêncio, ruído ou fala baixa, o reconhecimento de voz às vezes
 * "alucina" frases soltas em inglês ("Great.", "I'm there.", "Thank you.").
 * Este filtro descarta somente segmentos curtos que parecem essas alucinações:
 *
 *  1. o texto inteiro é uma interjeição conhecida ("uh huh", "thank you"...); ou
 *  2. o segmento é curto (até 8 palavras), não tem nenhuma palavra portuguesa
 *     reconhecível nem letra acentuada do português, e tem pelo menos uma
 *     palavra comum do inglês.
 *
 * Falas longas ou com qualquer palavra em português são sempre mantidas.
 */

const NOISE_SEGMENTS = new Set([
  'and', 'then', 'and then', 'what', 'who', 'uh', 'um', 'mm', 'mmm', 'hmm',
  'mhm', 'uh huh', 'mm hmm', 'mm hm', 'yeah', 'sure', 'so', 'you', 'the',
  'thank you', 'thanks', 'thanks for watching', 'hello', 'hi', 'hey', 'bye',
  'yes', 'no', 'maybe', 'i do', 'right', 'great', 'nice', 'see', 'most', 'okay',
]);

// Palavras do inglês que NÃO existem em português (evita "a", "no", "do", "me"...).
const ENGLISH_WORDS = new Set([
  'i', 'you', 'we', 'he', 'she', 'it', 'is', 'are', 'am', 'was', 'were', 'the',
  'an', 'and', 'or', 'but', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'what',
  'who', 'how', 'where', 'why', 'yes', 'not', 'yeah', 'right', 'great', 'nice',
  'maybe', 'bye', 'thanks', 'thank', 'please', 'think', 'believe', 'mean',
  'means', 'there', 'that', 'this', 'then', 'one', 'day', 'see', 'use', 'world',
  'missed', 'feel', 'want', 'have', 'been', 'look', 'looking', 'time', 'peace',
  'click', 'launching', 'till', 'fish', 'most', 'okay', 'sure', 'well', 'just',
  'really', 'good', 'like', 'know', 'go', 'back', 'now', 'here', 'thing',
  'would', 'could', 'will', 'can', 'your', 'my', 'eh',
]);

// Palavras muito comuns em português; basta uma delas para manter o segmento.
const PORTUGUESE_WORDS = new Set([
  'não', 'nao', 'sim', 'tá', 'ta', 'aí', 'ai', 'né', 'ne', 'então', 'pra', 'para',
  'você', 'voce', 'isso', 'esse', 'essa', 'aqui', 'agora', 'vai', 'pode', 'lá',
  'la', 'eu', 'tu', 'tem', 'está', 'esta', 'ele', 'ela', 'que', 'com', 'uma',
  'de', 'do', 'da', 'em', 'os', 'as', 'mas', 'se', 'por', 'mais', 'já', 'só',
  'pronto', 'certo', 'beleza', 'ok', 'obrigado', 'obrigada', 'tchau', 'olá',
  'bom', 'dia', 'tarde', 'noite', 'gente', 'cara', 'então', 'também', 'muito',
  'sem', 'foi', 'ser', 'são', 'sou', 'era', 'são', 'nós', 'nos', 'meu', 'seu',
  'vamos', 'vou', 'quer', 'quero',
]);

const PORTUGUESE_ACCENTS = /[áàâãéêíóôõúç]/i;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isNoiseSegment(text: string | undefined | null): boolean {
  if (!text) return true;
  const normalized = normalize(text);
  if (normalized === '') return true;
  if (NOISE_SEGMENTS.has(normalized)) return true;

  const words = normalized.split(' ');
  if (words.length > 8) return false;

  let english = 0;
  for (const word of words) {
    if (PORTUGUESE_WORDS.has(word) || PORTUGUESE_ACCENTS.test(word)) return false;
    if (ENGLISH_WORDS.has(word)) english += 1;
  }
  return english >= 1;
}

export function dropNoiseSegments<T extends { text: string }>(segments: T[]): T[] {
  return segments.filter((segment) => !isNoiseSegment(segment.text));
}
