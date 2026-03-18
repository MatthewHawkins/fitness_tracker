import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PageWrapper from '../components/layout/PageWrapper';
import { getWorkoutById, updateWorkout } from '../services/db/workoutStore';
import type { Workout } from '../types';

export default function WorkoutComplete() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const workoutId = Number(searchParams.get('id'));
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!workoutId) { navigate('/'); return; }
    getWorkoutById(workoutId).then(w => {
      if (w) {
        setWorkout(w);
        setNotes(w.notes || '');
      } else {
        navigate('/');
      }
    });
  }, [workoutId, navigate]);

  const handleSaveNotes = async () => {
    await updateWorkout(workoutId, { notes });
    navigate('/');
  };

  if (!workout) return null;

  const totalSets = workout.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSets = workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter(s => s.completed).length, 0
  );
  const totalVolume = workout.exercises.reduce(
    (sum, ex) => sum + ex.sets.reduce(
      (setSum, s) => setSum + (s.completed && s.weight && s.reps ? s.weight * s.reps : 0), 0
    ), 0
  );

  return (
    <PageWrapper>
      <div className="space-y-6 text-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Workout Complete!</h2>
          <p className="text-gray-500">{workout.workoutTypeName}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-primary-600">{workout.duration || 0}</p>
            <p className="text-xs text-gray-500">minutes</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-primary-600">{completedSets}/{totalSets}</p>
            <p className="text-xs text-gray-500">sets</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <p className="text-2xl font-bold text-primary-600">
              {totalVolume > 0 ? totalVolume.toLocaleString() : '—'}
            </p>
            <p className="text-xs text-gray-500">volume</p>
          </div>
        </div>

        {/* Exercise summary */}
        <div className="text-left space-y-2">
          {workout.exercises.map((ex, idx) => (
            <div key={idx} className="bg-white rounded-xl p-3 border border-gray-200">
              <h4 className="font-medium text-gray-900 text-sm">{ex.exerciseName}</h4>
              <div className="flex gap-3 mt-1 text-xs text-gray-500">
                {ex.sets.filter(s => s.completed).map((s, i) => (
                  <span key={i}>
                    {s.weight ? `${s.weight}×${s.reps || 0}` : s.reps ? `${s.reps} reps` : '—'}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Notes */}
        <div className="text-left">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Workout Notes
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How did it go? Any pain or observations? (e.g., 'Felt strong on bench, shoulder tight on OHP')"
            rows={3}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm resize-none"
          />
          <p className="text-xs text-gray-400 mt-1">
            These notes help the AI tailor future workouts for you.
          </p>
        </div>

        <button
          onClick={handleSaveNotes}
          className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 rounded-xl transition-colors"
        >
          Save & Done
        </button>
      </div>
    </PageWrapper>
  );
}
