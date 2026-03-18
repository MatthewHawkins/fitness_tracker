import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import PageWrapper from '../components/layout/PageWrapper';
import { db } from '../services/db/database';

export default function Dashboard() {
  const navigate = useNavigate();

  const recentWorkouts = useLiveQuery(
    () => db.workouts
      .filter(w => w.isCompleted)
      .reverse()
      .sortBy('date')
      .then(workouts => workouts.slice(0, 5)),
    []
  );

  return (
    <PageWrapper>
      <div className="space-y-6">
        {/* Quick Start */}
        <section>
          <button
            onClick={() => navigate('/start')}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-4 px-6 rounded-xl text-lg transition-colors shadow-md"
          >
            Start Workout
          </button>
        </section>

        {/* Recent Workouts */}
        <section>
          <h2 className="text-lg font-semibold text-gray-800 mb-3">Recent Workouts</h2>
          {!recentWorkouts || recentWorkouts.length === 0 ? (
            <div className="bg-white rounded-xl p-6 text-center text-gray-500 border border-gray-200">
              <p className="mb-1">No workouts yet</p>
              <p className="text-sm">Start your first workout to begin tracking!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentWorkouts.map((workout) => (
                <div
                  key={workout.id}
                  onClick={() => navigate(`/history/${workout.id}`)}
                  className="bg-white rounded-xl p-4 border border-gray-200 cursor-pointer hover:border-primary-300 transition-colors"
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
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageWrapper>
  );
}
