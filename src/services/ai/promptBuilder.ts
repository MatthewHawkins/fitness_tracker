import type { WorkoutGenerationRequest } from '../../types';

export function buildWorkoutPrompt(request: WorkoutGenerationRequest): string {
  const { workoutType, recentWorkouts, userNotes, preferences } = request;

  const unit = preferences.weightUnit;
  const hasHistory = recentWorkouts.length > 0;

  let prompt = `You are a knowledgeable personal trainer AI. Generate a workout plan for today.

## Workout Type
- Name: ${workoutType.name}
- Category: ${workoutType.category}
- Weight unit: ${unit}

## Guidelines
- Apply progressive overload: slightly increase weight (2.5-5 ${unit} for upper body, 5-10 ${unit} for lower body) OR add 1-2 reps compared to the most recent session.
- If the user hit all target reps on all sets last time, increase weight and reset to the lower end of the rep range.
- If the user didn't complete all reps, keep the same weight and aim for more reps.
- Choose 4-6 exercises appropriate for this workout type.
- Prescribe 3-4 sets per exercise with a target rep range.
- Consider any user notes about injuries, fatigue, or preferences.
`;

  if (hasHistory) {
    prompt += `\n## Recent Workout History (most recent first)\n`;
    for (const workout of recentWorkouts) {
      const dateStr = new Date(workout.date).toLocaleDateString();
      prompt += `\n### ${dateStr}${workout.duration ? ` (${workout.duration} min)` : ''}\n`;
      if (workout.notes) {
        prompt += `Notes: "${workout.notes}"\n`;
      }
      for (const ex of workout.exercises) {
        const setsStr = ex.sets
          .filter(s => s.completed)
          .map(s => {
            if (s.weight && s.reps) return `${s.weight}${unit} × ${s.reps}`;
            if (s.reps) return `${s.reps} reps`;
            if (s.duration) return `${s.duration}s`;
            if (s.distance) return `${s.distance} ${preferences.distanceUnit}`;
            return 'completed';
          })
          .join(', ');
        prompt += `- ${ex.exerciseName}: ${setsStr || 'no completed sets'}\n`;
      }
    }
  } else {
    prompt += `\n## No Prior History
This is the user's first "${workoutType.name}" workout. Generate a sensible starting workout with moderate weights. Use common rep ranges (8-12 for hypertrophy, 3-5 for strength).
`;
  }

  if (userNotes) {
    prompt += `\n## User Notes for Today\n"${userNotes}"\n`;
  }

  prompt += `
## Response Format
Respond with ONLY valid JSON matching this exact structure (no markdown, no code fences):
{
  "exercises": [
    {
      "exerciseName": "Exercise Name",
      "sets": [
        { "setNumber": 1, "targetReps": 10, "targetWeight": 135 }
      ],
      "notes": "Optional coaching note"
    }
  ],
  "rationale": "Brief explanation of why these exercises/weights/reps were chosen and what changed from last session"
}`;

  return prompt;
}
