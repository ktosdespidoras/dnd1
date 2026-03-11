import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Dices, Users, Plus, Sparkles } from 'lucide-react';
import ThemeSelector from '../components/ThemeSelector';
import MagicalProgressBar from '../components/MagicalProgressBar';

export default function Home() {
  const navigate = useNavigate();
  const [roomName, setRoomName] = useState('');
  const [joinId, setJoinId] = useState('');
  const [language, setLanguage] = useState<'ru' | 'en'>('ru');
  const [pendingRoomId, setPendingRoomId] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [createProgress, setCreateProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedTheme = localStorage.getItem('dnd_theme') || 'emerald';
    document.documentElement.setAttribute('data-theme', savedTheme);
    const savedLanguage = localStorage.getItem('dnd_language');
    if (savedLanguage === 'en' || savedLanguage === 'ru') {
      setLanguage(savedLanguage);
    }
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    
    if (!roomName.trim()) {
      setError('Please enter a campaign name');
      return;
    }

    setIsCreating(true);
    setCreateProgress(0);

    // Simulate magical progress
    const progressInterval = setInterval(() => {
      setCreateProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + Math.random() * 15;
      });
    }, 200);

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: roomName || 'New Adventure' })
      });

      const contentType = res.headers.get('content-type');
      if (!res.ok) {
        if (contentType && contentType.includes('application/json')) {
          const errorData = await res.json();
          throw new Error(errorData.details || errorData.error || 'Unknown error');
        } else {
          const text = await res.text();
          throw new Error(text || `Server error: ${res.status}`);
        }
      }

      const data = await res.json();
      setCreateProgress(100);
      clearInterval(progressInterval);

      // Small delay to show completion
      await new Promise(resolve => setTimeout(resolve, 500));
      setPendingRoomId(data.id);
      setIsCreating(false);
    } catch (error: any) {
      console.error('Failed to create room', error);
      clearInterval(progressInterval);
      setIsCreating(false);
      setError(error.message || 'Failed to create campaign');
    }
  };

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    if (!joinId) {
      setError('Please enter a Room ID');
      return;
    }
    localStorage.setItem('dnd_language', language);
    navigate(`/room/${joinId}`);
  };

  const handleSelectLanguage = (selected: 'ru' | 'en') => {
    if (!pendingRoomId) return;
    localStorage.setItem('dnd_language', selected);
    setLanguage(selected);
    navigate(`/room/${pendingRoomId}`);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 relative">
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <ThemeSelector />
      </div>
      
      {/* Error Banner */}
      {error && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-full max-w-md">
          <div className="bg-red-900/90 border border-red-700 rounded-xl p-4 shadow-2xl backdrop-blur-sm">
            <div className="flex items-center justify-between gap-4">
              <p className="text-red-100 text-sm">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-red-300 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full space-y-8"
      >
        <div className="text-center">
          <Dices className="mx-auto h-16 w-16 text-brand-500 mb-4" />
          <h1 className="text-4xl font-bold tracking-tight text-white">AI Dungeon Master</h1>
          <p className="mt-2 text-zinc-400">Co-op D&D Simulator powered by Pollinations AI</p>
        </div>

        <AnimatePresence>
          {isCreating ? (
            <MagicalProgressBar
              progress={createProgress}
              message="Conjuring your campaign..."
              variant="arcane"
            />
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="bg-zinc-900 p-6 rounded-2xl border border-zinc-800 shadow-xl space-y-6"
            >
              <div>
                <form onSubmit={handleCreate} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-2">Create New Campaign</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 text-white"
                        placeholder="Campaign Name"
                        required
                      />
                      <button type="submit" className="bg-brand-600 hover:bg-brand-500 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2">
                        <Plus className="w-5 h-5" /> Create
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              <div className="pt-4 border-t border-zinc-800">
                <form onSubmit={handleJoin} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-zinc-300 mb-2">Join Existing Campaign</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={joinId}
                        onChange={(e) => setJoinId(e.target.value)}
                        className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500 text-white"
                        placeholder="Paste Room ID"
                      />
                      <button type="submit" className="bg-zinc-800 hover:bg-zinc-700 text-white px-6 py-3 rounded-xl font-medium transition-colors flex items-center gap-2">
                        <Users className="w-5 h-5" /> Join
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      {pendingRoomId && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl p-8 w-full max-w-lg text-center space-y-6">
            <h2 className="text-2xl font-bold text-white">Choose Language</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => handleSelectLanguage('ru')}
                className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-6 py-8 text-white text-xl font-semibold hover:bg-zinc-800 transition-colors"
              >
                <span className="text-4xl">🇷🇺</span>
                Русский
              </button>
              <button
                type="button"
                onClick={() => handleSelectLanguage('en')}
                className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-6 py-8 text-white text-xl font-semibold hover:bg-zinc-800 transition-colors"
              >
                <span className="text-4xl">🇺🇸</span>
                English
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
