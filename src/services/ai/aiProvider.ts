import type { AIProvider, UserPreferences } from '../../types';
import { ClaudeProvider } from './claudeProvider';
import { OpenAIProvider } from './openaiProvider';

export function createAIProvider(preferences: UserPreferences): AIProvider | null {
  const { aiProvider, aiApiKey } = preferences;

  if (aiProvider === 'none' || !aiApiKey) {
    return null;
  }

  switch (aiProvider) {
    case 'claude':
      return new ClaudeProvider(aiApiKey);
    case 'openai':
      return new OpenAIProvider(aiApiKey);
    default:
      return null;
  }
}
