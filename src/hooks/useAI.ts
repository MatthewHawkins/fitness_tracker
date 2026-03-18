import { useState, useCallback } from 'react';
import type { WorkoutType, GeneratedWorkout, UserPreferences } from '../types';
import { createAIProvider } from '../services/ai/aiProvider';
import { getRecentWorkoutsByType } from '../services/db/workoutStore';

function loadPreferences(): UserPreferences {
  const saved = localStorage.getItem('fittrack_preferences');
  return saved
    ? JSON.parse(saved)
    : { weightUnit: 'lbs', distanceUnit: 'miles', restTimerDefault: 90, aiProvider: 'none', aiApiKey: '' };
}

export function useAI() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generateWorkout = useCallback(async (
    workoutType: WorkoutType,
    userNotes: string = ''
  ): Promise<GeneratedWorkout | null> => {
    const preferences = loadPreferences();
    const provider = createAIProvider(preferences);

    if (!provider) {
      setError('No AI provider configured. Go to Settings to add an API key.');
      return null;
    }

    setLoading(true);
    setError(null);

    try {
      const recentWorkouts = await getRecentWorkoutsByType(workoutType.id!, 5);

      const generated = await provider.generateWorkout({
        workoutType,
        recentWorkouts,
        userNotes,
        preferences,
      });

      return generated;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate workout';
      setError(message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const isConfigured = useCallback((): boolean => {
    const prefs = loadPreferences();
    return prefs.aiProvider !== 'none' && !!prefs.aiApiKey;
  }, []);

  return { generateWorkout, loading, error, clearError, isConfigured };
}
