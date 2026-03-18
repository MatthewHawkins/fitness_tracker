import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import { getWorkoutById } from '../services/db/workoutStore';
import type { Workout } from '../types';

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState<Workout | null>(null);

  useEffect(() => {
    if (!id) { navigate('/history'); return; }
    getWorkoutById(Number(id)).then(w => {
      if (w) setWorkout(w);
      else navigate('/history');
    });
  }, [id, navigate]);

  if (!workout) return null;

  return (
    <PageWrapper>
      <div className="space-y-4">
        <button
          onClick={() => navigate('/history')}
          className="text-sm text-primary-600"
        >
          &larr; Back to History
        </button>

        <div>
          <h2 className="text-xl font-bold text-gray-900">{workout.workoutTypeName}</h2>
          <p className="text-sm text-gray-500">
            {new Date(workout.date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
            {workout.duration ? ` · ${workout.duration} min` : ''}
          </p>
        </div>

        {workout.notes && (
          <div className="bg-yellow-50 rounded-xl p-3 border border-yellow-200">
            <p className="text-sm text-yellow-800 italic">{workout.notes}</p>
          </div>
        )}

        <div className="space-y-3">
          {workout.exercises.map((ex, idx) => (
            <div key={idx} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">{ex.exerciseName}</h3>
              </div>
              <div className="divide-y divide-gray-50">
                <div className="grid grid-cols-4 gap-2 px-4 py-2 text-xs text-gray-400 font-medium">
                  <span>Set</span>
                  <span>Weight</span>
                  <span>Reps</span>
                  <span>Status</span>
                </div>
                {ex.sets.map((set, sIdx) => (
                  <div key={sIdx} className={`grid grid-cols-4 gap-2 px-4 py-2 text-sm ${
                    set.completed ? 'text-gray-900' : 'text-gray-400'
                  }`}>
                    <span>{set.setNumber}</span>
                    <span>{set.weight ?? '—'}</span>
                    <span>{set.reps ?? '—'}</span>
                    <span>{set.completed ? '✓' : '—'}</span>
                  </div>
                ))}
              </div>
              {ex.notes && (
                <div className="px-4 py-2 border-t border-gray-100">
                  <p className="text-xs text-gray-500 italic">{ex.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
