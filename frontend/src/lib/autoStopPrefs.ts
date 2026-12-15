/**
 * Preferências do encerramento automático por silêncio.
 * Guardadas no localStorage (por usuário/computador).
 */
const ENABLED_KEY = 'escriba_auto_stop_enabled';
const MINUTES_KEY = 'escriba_auto_stop_minutes';

export const AUTO_STOP_MINUTES_OPTIONS = [5, 10, 15, 30] as const;
export const DEFAULT_AUTO_STOP_MINUTES = 10;
/** Tempo (segundos) que o aviso espera por uma resposta antes de encerrar. */
export const AUTO_STOP_COUNTDOWN_SECONDS = 60;
/** Folga mantida no áudio depois da última fala (segundos). */
export const AUTO_STOP_TAIL_SECONDS = 5;

export const AUTO_STOP_PREFS_EVENT = 'escriba-auto-stop-prefs-changed';

export interface AutoStopPrefs {
  enabled: boolean;
  minutes: number;
}

export function getAutoStopPrefs(): AutoStopPrefs {
  try {
    const enabledRaw = localStorage.getItem(ENABLED_KEY);
    const minutesRaw = Number(localStorage.getItem(MINUTES_KEY));
    const minutes = (AUTO_STOP_MINUTES_OPTIONS as readonly number[]).includes(minutesRaw)
      ? minutesRaw
      : DEFAULT_AUTO_STOP_MINUTES;
    return { enabled: enabledRaw === null ? true : enabledRaw === 'true', minutes };
  } catch {
    return { enabled: true, minutes: DEFAULT_AUTO_STOP_MINUTES };
  }
}

export function setAutoStopPrefs(prefs: Partial<AutoStopPrefs>): void {
  try {
    if (prefs.enabled !== undefined) localStorage.setItem(ENABLED_KEY, String(prefs.enabled));
    if (prefs.minutes !== undefined) localStorage.setItem(MINUTES_KEY, String(prefs.minutes));
    window.dispatchEvent(new Event(AUTO_STOP_PREFS_EVENT));
  } catch (error) {
    console.warn('Não foi possível salvar as preferências de encerramento automático:', error);
  }
}
