import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useProfile } from './state/useProfile';
import { AssistantButton } from './ui/assistant/AssistantButton';
import { CheckinBanner } from './ui/components/CheckinBanner';
import { NavBar } from './ui/components/NavBar';
import { TodayScreen } from './ui/screens/TodayScreen';
import { ProgressScreen } from './ui/screens/ProgressScreen';
import { TasksScreen } from './ui/screens/TasksScreen';
import { CalendarScreen } from './ui/screens/CalendarScreen';
import { ConfirmScreen } from './ui/screens/ConfirmScreen';
import { ProfileScreen } from './ui/screens/ProfileScreen';
import { OnboardingScreen } from './ui/screens/onboarding/OnboardingScreen';

/** Rutas activas. Cada módulo nuevo añade aquí su pantalla y su entrada en NavBar. */
export function App() {
  const { ready, load, profile } = useProfile();
  useEffect(() => { void load(); }, [load]);

  if (!ready) return <div className="p-8 text-sm text-stone-400">Cargando…</div>;
  if (!profile?.onboarded) return <OnboardingScreen />;
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <NavBar />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-6 md:pb-10">
        <Routes>
          <Route path="/hoy" element={<TodayScreen />} />
          <Route path="/progreso" element={<ProgressScreen />} />
          <Route path="/tareas" element={<TasksScreen />} />
          <Route path="/calendario" element={<CalendarScreen />} />
          <Route path="/confirmar" element={<ConfirmScreen />} />
          <Route path="/perfil" element={<ProfileScreen />} />
          <Route path="*" element={<Navigate to="/hoy" replace />} />
        </Routes>
      </main>
      <CheckinBanner />
      <AssistantButton />
    </div>
  );
}
