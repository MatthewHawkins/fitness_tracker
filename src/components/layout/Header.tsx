import { useLocation } from 'react-router-dom';

const pageTitles: Record<string, string> = {
  '/': 'FitTrack AI',
  '/start': 'Start Workout',
  '/active': 'Active Workout',
  '/complete': 'Workout Complete',
  '/history': 'History',
  '/progress': 'Progress',
  '/settings': 'Settings',
};

export default function Header() {
  const location = useLocation();
  const path = location.pathname;
  const title = pageTitles[path] || (path.startsWith('/history/') ? 'Workout Detail' : 'FitTrack AI');

  return (
    <header className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 py-3">
      <h1 className="text-xl font-bold text-primary-600 text-center">{title}</h1>
    </header>
  );
}
