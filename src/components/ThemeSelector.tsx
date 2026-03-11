import { useEffect, useState } from 'react';
import { Palette } from 'lucide-react';

const THEMES = [
  { id: 'emerald', name: 'Emerald', color: 'bg-emerald-500' },
  { id: 'crimson', name: 'Crimson', color: 'bg-rose-500' },
  { id: 'amethyst', name: 'Amethyst', color: 'bg-violet-500' },
  { id: 'sapphire', name: 'Sapphire', color: 'bg-blue-500' },
  { id: 'amber', name: 'Amber', color: 'bg-amber-500' },
];

export default function ThemeSelector() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTheme, setCurrentTheme] = useState('emerald');

  useEffect(() => {
    const savedTheme = localStorage.getItem('dnd_theme') || 'emerald';
    setCurrentTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  const changeTheme = (themeId: string) => {
    setCurrentTheme(themeId);
    localStorage.setItem('dnd_theme', themeId);
    document.documentElement.setAttribute('data-theme', themeId);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white"
        title="Change Theme"
      >
        <Palette className="w-5 h-5" />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-48 bg-zinc-900 border border-zinc-800 rounded-xl shadow-xl overflow-hidden z-50">
          <div className="p-2">
            <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 px-2">Select Theme</h3>
            {THEMES.map(theme => (
              <button
                key={theme.id}
                onClick={() => changeTheme(theme.id)}
                className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg text-sm transition-colors ${currentTheme === theme.id ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}`}
              >
                <span className={`w-4 h-4 rounded-full ${theme.color}`}></span>
                {theme.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
