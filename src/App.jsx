import { useState, useEffect } from 'react';
import { loadSessionKey, loadVault, clearSessionKey } from './lib/store';
import Onboarding from './components/Onboarding';
import Unlock from './components/Unlock';
import Dashboard from './components/Dashboard';

function App() {
  const [view, setView] = useState('loading'); // loading, onboarding, unlock, dashboard

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      // 1. Check if unlocked (session key exists)
      const sessionKey = await loadSessionKey();
      if (sessionKey) {
        setView('dashboard');
        return;
      }

      // 2. Check if vault exists
      const vault = await loadVault();
      if (vault) {
        setView('unlock');
      } else {
        setView('onboarding');
      }
    } catch (err) {
      console.error('Auth check failed:', err);
      // Fallback to onboarding or error state
      setView('onboarding');
    }
  };

  const handleLock = async () => {
    await clearSessionKey();
    setView('unlock');
    // Notify background to lock? (Session clear is enough via store listener if we had one, but manual setView is fine)
  };

  if (view === 'loading') {
    return <div className="center h-full">Loading...</div>;
  }

  return (
    <div className="app-container" style={{ width: '100%', height: '600px', display: 'flex', flexDirection: 'column' }}>
      {view === 'onboarding' && <Onboarding onComplete={() => setView('dashboard')} />}
      {view === 'unlock' && <Unlock onUnlock={() => setView('dashboard')} />}
      {view === 'dashboard' && <Dashboard onLock={handleLock} />}
    </div>
  );
}

export default App;
