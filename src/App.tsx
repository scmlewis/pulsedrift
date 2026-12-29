import { useEffect } from 'react';
import { useAppStore } from './store/useAppStore';
import { AmbientParticles } from './components/AmbientParticles';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { TimerSection } from './components/TimerSection';
import { BreathingModal } from './components/BreathingModal';
import { GroundingModal } from './components/GroundingModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { SettingsModal } from './components/SettingsModal';
import { CompletionOverlay } from './components/CompletionOverlay';
import { ConfirmDialog } from './components/ConfirmDialog';
import { ToastContainer } from './components/ToastContainer';

export function App() {
  const theme = useAppStore((s) => s.data.settings.theme);
  const focusMode = useAppStore((s) => s.focusMode);
  const hydrate = useAppStore((s) => s.hydrate);
  const toggleTimer = useAppStore((s) => s.toggleTimer);
  const resetTimer = useAppStore((s) => s.resetTimer);
  const toggleFocusMode = useAppStore((s) => s.toggleFocusMode);
  const setActiveModal = useAppStore((s) => s.setActiveModal);
  const activeModal = useAppStore((s) => s.activeModal);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (theme === 'default') {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (activeModal) {
          setActiveModal(null);
        } else if (focusMode) {
          toggleFocusMode(false);
        }
        return;
      }

      if (isTyping || activeModal) return;

      if (e.code === 'Space') {
        e.preventDefault();
        toggleTimer();
      } else if (e.key === 'r' || e.key === 'R') {
        resetTimer();
      } else if (e.key === 'f' || e.key === 'F') {
        toggleFocusMode();
      } else if (e.key === 'c' || e.key === 'C') {
        setActiveModal('grounding');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal, focusMode, resetTimer, setActiveModal, toggleFocusMode, toggleTimer]);

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="zen-backdrop" aria-hidden="true" />
      <AmbientParticles />

      <Header />

      <div
        className={`relative z-10 flex flex-1 flex-col-reverse lg:flex-row items-center lg:items-start justify-center gap-8 px-4 sm:px-6 pb-10 max-w-6xl mx-auto w-full ${
          focusMode ? 'justify-center items-center' : 'pt-2 lg:pt-6'
        }`}
      >
        {!focusMode && <Sidebar />}
        <TimerSection />
      </div>

      <BreathingModal />
      <GroundingModal />
      <HistoryDrawer />
      <SettingsModal />
      <CompletionOverlay />
      <ConfirmDialog />
      <ToastContainer />
    </div>
  );
}
