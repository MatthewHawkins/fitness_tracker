import { useLiveQuery } from 'dexie-react-hooks';
import PageWrapper from '../components/layout/PageWrapper';
import { db } from '../services/db/database';

export default function History() {
  const workouts = useLiveQuery(
    () => db.workouts
      .filter(w => w.isCompleted)
      .reverse()
      .sortBy('date')
  );

  return (
    <PageWrapper>
      <div className="space-y-4">
        {!workouts || workouts.length === 0 ? (
          <div className="bg-white rounded-xl p-6 text-center text-gray-500 border border-gray-200">
            <p>No completed workouts yet.</p>
          </div>
        ) : (
          workouts.map((workout) => (
            <div
              key={workout.id}
              className="bg-white rounded-xl p-4 border border-gray-200"
            >
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-medium text-gray-900">{workout.workoutTypeName}</h3>
                  <p className="text-sm text-gray-500">
                    {workout.exercises.length} exercises
                    {workout.duration ? ` · ${workout.duration} min` : ''}
                  </p>
                </div>
                <span className="text-sm text-gray-400">
                  {new Date(workout.date).toLocaleDateString()}
                </span>
              </div>
              {workout.notes && (
                <p className="mt-2 text-sm text-gray-600 italic">{workout.notes}</p>
              )}
            </div>
          ))
        )}
      </div>
    </PageWrapper>
  );
}
