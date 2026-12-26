import { Routes, Route } from 'react-router-dom';
import { ROUTES } from './routes';

export default function App() {
  return (
    <Routes>
      {ROUTES.map((r) => <Route key={r.path} path={r.path} element={<main className="mx-auto max-w-2xl p-6"><h1>{r.heading}</h1><p className="mt-3">Bhorosa AI is being built. Sample data only.</p></main>} />)}
    </Routes>
  );
}
