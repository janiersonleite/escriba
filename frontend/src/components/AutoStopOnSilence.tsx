'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { emit, listen } from '@tauri-apps/api/event';
import { toast } from 'sonner';
import { Clock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';
import { useRecordingState } from '@/contexts/RecordingStateContext';
import { transcriptService } from '@/services/transcriptService';
import {
  AUTO_STOP_COUNTDOWN_SECONDS,
  AUTO_STOP_PREFS_EVENT,
  AUTO_STOP_TAIL_SECONDS,
  getAutoStopPrefs,
} from '@/lib/autoStopPrefs';

type StopOutcome = 'stopped' | 'not_active' | string;

/**
 * Encerra automaticamente uma gravação esquecida ligada.
 *
 * Quando não chega nenhuma fala nova por X minutos (configurável), mostra um aviso com
 * contagem regressiva. Se o usuário não responder, a gravação é encerrada e o silêncio
 * do final é cortado do áudio, que termina logo depois da última fala.
 */
export function AutoStopOnSilence() {
  const { isRecording, isPaused } = useRecordingState();

  const [prefs, setPrefs] = useState(getAutoStopPrefs);
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTO_STOP_COUNTDOWN_SECONDS);

  const lastSpeechWallRef = useRef<number>(Date.now());
  const lastSpeechAudioEndRef = useRef<number>(0);
  const stoppingRef = useRef(false);
  const showWarningRef = useRef(false);

  useEffect(() => {
    showWarningRef.current = showWarning;
  }, [showWarning]);

  // Mantém as preferências sincronizadas com a tela de configurações.
  useEffect(() => {
    const refresh = () => setPrefs(getAutoStopPrefs());
    window.addEventListener(AUTO_STOP_PREFS_EVENT, refresh);
    return () => window.removeEventListener(AUTO_STOP_PREFS_EVENT, refresh);
  }, []);

  // Nova gravação (ou retomada depois de uma pausa): zera o relógio do silêncio.
  useEffect(() => {
    if (isRecording && !isPaused) {
      lastSpeechWallRef.current = Date.now();
    }
    if (!isRecording) {
      lastSpeechAudioEndRef.current = 0;
      stoppingRef.current = false;
      setShowWarning(false);
    }
  }, [isRecording, isPaused]);

  // Cada fala nova (já sem o ruído) reinicia o relógio.
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    transcriptService
      .onTranscriptUpdate((update) => {
        if (update.is_partial) return;
        lastSpeechWallRef.current = Date.now();
        if (typeof update.audio_end_time === 'number' && update.audio_end_time > lastSpeechAudioEndRef.current) {
          lastSpeechAudioEndRef.current = update.audio_end_time;
        }
        if (showWarningRef.current) setShowWarning(false);
      })
      .then((fn) => {
        unlisten = fn;
      })
      .catch((error) => console.warn('AutoStopOnSilence: falha ao ouvir a transcrição', error));
    return () => unlisten?.();
  }, []);

  const performAutoStop = useCallback(async () => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    setShowWarning(false);

    const keepSeconds = lastSpeechAudioEndRef.current + AUTO_STOP_TAIL_SECONDS;
    const hadSpeech = lastSpeechAudioEndRef.current > 0;

    let folderPath: string | null = null;
    const unlistenStopped = await listen<{ folder_path?: string | null }>('recording-stopped', (event) => {
      folderPath = event.payload?.folder_path ?? null;
    });

    try {
      const outcome = await invoke<StopOutcome>('stop_recording', { args: { save_path: '' } });
      if (outcome !== 'stopped') {
        stoppingRef.current = false;
        return;
      }
      // Mesmo caminho do ícone da bandeja: o processamento pós-gravação é feito pelo provedor global.
      await emit('recording-stop-complete', true);

      let message = 'Gravação encerrada automaticamente por falta de fala.';
      if (hadSpeech && folderPath) {
        try {
          const secondsKept = await invoke<number>('trim_recording_audio', {
            folderPath,
            keepSeconds,
          });
          message += ` O silêncio do final foi removido do áudio (${Math.round(secondsKept / 60)} min mantidos).`;
        } catch (error) {
          console.warn('Falha ao cortar o silêncio final do áudio:', error);
          message += ' Não foi possível cortar o silêncio do áudio.';
        }
      }
      toast.info(message, { duration: 12000 });
    } catch (error) {
      console.error('Falha ao encerrar a gravação automaticamente:', error);
      toast.error('Não foi possível encerrar a gravação automaticamente.');
      stoppingRef.current = false;
    } finally {
      unlistenStopped();
    }
  }, []);

  // Vigia o silêncio.
  useEffect(() => {
    if (!isRecording || isPaused || !prefs.enabled) return;
    const limitMs = prefs.minutes * 60 * 1000;

    const timer = setInterval(() => {
      if (stoppingRef.current || showWarningRef.current) return;
      if (Date.now() - lastSpeechWallRef.current >= limitMs) {
        setSecondsLeft(AUTO_STOP_COUNTDOWN_SECONDS);
        setShowWarning(true);
        // Aviso do sistema, caso o app esteja em segundo plano.
        import('@tauri-apps/plugin-notification')
          .then(({ sendNotification }) =>
            sendNotification({
              title: 'Escriba: a reunião terminou?',
              body: `Sem fala há ${prefs.minutes} minutos. A gravação será encerrada em ${AUTO_STOP_COUNTDOWN_SECONDS} segundos.`,
            })
          )
          .catch(() => {});
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [isRecording, isPaused, prefs.enabled, prefs.minutes]);

  // Contagem regressiva do aviso.
  useEffect(() => {
    if (!showWarning) return;
    const timer = setInterval(() => {
      setSecondsLeft((current) => current - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [showWarning]);

  useEffect(() => {
    if (showWarning && secondsLeft <= 0) {
      performAutoStop();
    }
  }, [showWarning, secondsLeft, performAutoStop]);

  const handleContinue = () => {
    lastSpeechWallRef.current = Date.now();
    setShowWarning(false);
  };

  return (
    <Dialog open={showWarning && isRecording} onOpenChange={(open) => { if (!open) handleContinue(); }}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-amber-600" />
            A reunião terminou?
          </DialogTitle>
          <DialogDescription>
            Não há fala há {prefs.minutes} minutos. Se ninguém responder, a gravação será encerrada em{' '}
            <strong>{Math.max(secondsLeft, 0)} s</strong> e o silêncio do final será cortado do áudio.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={handleContinue}>
            Continuar gravando
          </Button>
          <Button onClick={performAutoStop} className="bg-blue-600 hover:bg-blue-700">
            Encerrar agora
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
