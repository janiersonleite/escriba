/**
 * Filtro de ruído da transcrição.
 *
 * Em trechos de silêncio ou ruído, o reconhecimento de voz às vezes devolve
 * frases soltas em inglês ("And then", "What", "Uh."). Este filtro descarta
 * apenas segmentos cujo texto inteiro é uma dessas interjeições, para não
 * apagar falas reais. Palavras que também existem em português ("ok", "oh")
 * ficaram de fora de propósito.
 */
const NOISE_SEGMENTS = new Set([
  'and', 'then', 'and then', 'what', 'who', 'uh', 'um', 'mm', 'mmm', 'hmm',
  'mhm', 'uh huh', 'yeah', 'sure', 'so', 'you', 'the', 'thank you', 'thanks',
  'thanks for watching',
]);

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
  return normalized === '' || NOISE_SEGMENTS.has(normalized);
}

export function dropNoiseSegments<T extends { text: string }>(segments: T[]): T[] {
  return segments.filter((segment) => !isNoiseSegment(segment.text));
}
