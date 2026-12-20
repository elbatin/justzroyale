import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import { ToastHost } from './components/ui/ToastHost';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const AuthPage = lazy(() => import('./pages/AuthPage'));
const HomePage = lazy(() => import('./pages/HomePage'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const WheelPage = lazy(() => import('./pages/WheelPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const BlackjackGamePage = lazy(() => import('./pages/BlackjackGamePage'));
const PenaltyGamePage = lazy(() => import('./pages/PenaltyGamePage'));
const HorseRacingPage = lazy(() => import('./pages/HorseRacingPage'));

const RoulettePage = lazy(() => import('./pages/RoulettePage'));
const AviatorPage = lazy(() => import('./pages/AviatorRealtimePage'));
const PlinkoPage = lazy(() => import('./pages/PlinkoGamePage'));
const LeaderboardPage = lazy(() => import('./pages/LeaderboardPage'));
const ChickenRoadPage = lazy(() => import('./pages/ChickenRoadPage'));
const SweetBonanzaPage = lazy(() => import('./pages/SweetBonanzaPage'));
const GatesOfOlympusPage = lazy(() => import('./pages/GatesOfOlympusPage'));
const MinesPage = lazy(() => import('./pages/MinesPage'));
const SportsPage = lazy(() => import('./pages/SportsPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
// Yeni arayüz (Faz 2): eski akışa dokunmayan ayrı "/new" dalı.
const NewApp = lazy(() =>
  import('./pages/new/NewApp').then((m) => ({ default: m.NewApp }))
);

function LoadingScreen() {
  return (
    <div className="min-h-screen bg-gray-950 flex items-center justify-center">
      <div className="text-[#C9A84C] text-4xl animate-pulse">🎰</div>
    </div>
  );
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, hydrated, user } = useAuthStore();
  if (!hydrated) return <LoadingScreen />;
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (!user) return <LoadingScreen />;
  return <>{children}</>;
}

function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, hydrated } = useAuthStore();
  if (!hydrated) return <LoadingScreen />;
  if (isAuthenticated) return <Navigate to="/home" replace />;
  return <>{children}</>;
}

function App() {
  const { hydrateUser } = useAuthStore();

  useEffect(() => {
    void hydrateUser();
  }, [hydrateUser]);

  return (
    <Suspense fallback={<LoadingScreen />}>
      <ToastHost />
      <Routes>
        <Route path="/new/*" element={<NewApp />} />
        <Route path="/" element={
          <RedirectIfAuth>
            <LandingPage
              onLogin={() => window.location.assign('/auth')}
              onRegister={() => window.location.assign('/auth')}
            />
          </RedirectIfAuth>
        } />
        <Route path="/auth" element={
          <RedirectIfAuth><AuthPage /></RedirectIfAuth>
        } />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/home" element={
          <RequireAuth><HomePage /></RequireAuth>
        } />
        <Route path="/shop" element={
          <RequireAuth><ShopPage /></RequireAuth>
        } />
        <Route path="/wheel" element={
          <RequireAuth><WheelPage /></RequireAuth>
        } />
        <Route path="/profile/:username" element={
          <RequireAuth><ProfilePage /></RequireAuth>
        } />
        <Route path="/game/blackjack" element={
          <RequireAuth><BlackjackGamePage /></RequireAuth>
        } />
        <Route path="/game/penalty" element={
          <RequireAuth><PenaltyGamePage /></RequireAuth>
        } />
        <Route path="/game/horse-racing" element={
          <RequireAuth><HorseRacingPage /></RequireAuth>
        } />
        <Route path="/game/roulette" element={
          <RequireAuth><RoulettePage /></RequireAuth>
        } />
        <Route path="/game/aviator" element={
          <RequireAuth><AviatorPage /></RequireAuth>
        } />
        <Route path="/game/plinko" element={
          <RequireAuth><PlinkoPage /></RequireAuth>
        } />
        <Route path="/game/chicken-road" element={
          <RequireAuth><ChickenRoadPage /></RequireAuth>
        } />
        <Route path="/game/sweet-bonanza" element={
          <RequireAuth><SweetBonanzaPage /></RequireAuth>
        } />
        <Route path="/game/gates-of-olympus" element={
          <RequireAuth><GatesOfOlympusPage /></RequireAuth>
        } />
        <Route path="/game/mines" element={
          <RequireAuth><MinesPage /></RequireAuth>
        } />
        <Route path="/leaderboard" element={
          <RequireAuth><LeaderboardPage /></RequireAuth>
        } />
        <Route path="/sports" element={
          <RequireAuth><SportsPage /></RequireAuth>
        } />
        <Route path="/sports/my-bets" element={
          <RequireAuth><SportsPage /></RequireAuth>
        } />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
