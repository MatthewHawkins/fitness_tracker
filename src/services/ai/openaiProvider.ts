import type { AIProvider, WorkoutGenerationRequest, GeneratedWorkout } from '../../types';
import { buildWorkoutPrompt } from './promptBuilder';
import { parseAIResponse } from './parseResponse';

export class OpenAIProvider implements AIProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateWorkout(request: WorkoutGenerationRequest): Promise<GeneratedWorkout> {
    const prompt = buildWorkoutPrompt(request);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a knowledgeable personal trainer. Always respond with valid JSON only, no markdown.',
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 2048,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    return parseAIResponse(content, request.workoutType.id!);
  }
}
