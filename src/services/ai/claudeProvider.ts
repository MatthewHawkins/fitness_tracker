import type { AIProvider, WorkoutGenerationRequest, GeneratedWorkout } from '../../types';
import { buildWorkoutPrompt } from './promptBuilder';
import { parseAIResponse } from './parseResponse';

const PROXY_URL = 'http://localhost:3001/api/claude';

export class ClaudeProvider implements AIProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateWorkout(request: WorkoutGenerationRequest): Promise<GeneratedWorkout> {
    const prompt = buildWorkoutPrompt(request);

    const response = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey: this.apiKey,
        model: 'claude-sonnet-4-20250514',
        maxTokens: 2048,
        messages: [
          { role: 'user', content: prompt },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Claude API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const content = data.content?.[0]?.text;

    if (!content) {
      throw new Error('No content in Claude response');
    }

    return parseAIResponse(content, request.workoutType.id!);
  }
}
