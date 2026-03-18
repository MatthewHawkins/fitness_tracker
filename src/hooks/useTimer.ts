import { useState, useEffect, useCallback, useRef } from 'react';

interface UseTimerReturn {
  secondsLeft: number;
  isRunning: boolean;
  start: (seconds: number) => void;
  stop: () => void;
  reset: () => void;
}

export function useRestTimer(): UseTimerReturn {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<number | null>(null);

  const playBeep = useCallback(() => {
    try {
      const ctx = new AudioContext();
      // Play 3 short beeps
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 800;
        gain.gain.value = 0.3;
        osc.start(ctx.currentTime + i * 0.2);
        osc.stop(ctx.currentTime + i * 0.2 + 0.15);
      }
    } catch {
      // Audio not available
    }
  }, []);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
  }, []);

  const start = useCallback((seconds: number) => {
    stop();
    setSecondsLeft(seconds);
    setIsRunning(true);
  }, [stop]);

  const reset = useCallback(() => {
    stop();
    setSecondsLeft(0);
  }, [stop]);

  useEffect(() => {
    if (!isRunning || secondsLeft <= 0) return;

    intervalRef.current = window.setInterval(() => {
      setSecondsLeft(prev => {
        if (prev <= 1) {
          stop();
          playBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, secondsLeft, stop, playBeep]);

  return { secondsLeft, isRunning, start, stop, reset };
}
