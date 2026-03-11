import { useState, FormEvent } from 'react';
import { motion } from 'motion/react';

const RACES = ['Human', 'Elf', 'Dwarf', 'Halfling', 'Dragonborn', 'Tiefling'];
const CLASSES = ['Fighter', 'Wizard', 'Rogue', 'Cleric', 'Ranger', 'Paladin'];
const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];

export default function CharacterCreation({
  onComplete,
  isSubmitting
}: {
  onComplete: (data: any) => Promise<void>;
  isSubmitting?: boolean;
}) {
  const [name, setName] = useState('');
  const [race, setRace] = useState(RACES[0]);
  const [charClass, setCharClass] = useState(CLASSES[0]);
  
  const [scores, setScores] = useState({
    STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0
  });
  const [availableScores, setAvailableScores] = useState([...STANDARD_ARRAY]);

  const assignScore = (stat: string, score: number) => {
    const currentScore = scores[stat as keyof typeof scores];
    let newAvailable = [...availableScores];
    
    if (currentScore !== 0) {
      newAvailable.push(currentScore);
    }
    
    newAvailable = newAvailable.filter(s => s !== score);
    
    setScores(prev => ({ ...prev, [stat]: score }));
    setAvailableScores(newAvailable.sort((a, b) => b - a));
  };

  const unassignScore = (stat: string) => {
    const currentScore = scores[stat as keyof typeof scores];
    if (currentScore === 0) return;
    
    setScores(prev => ({ ...prev, [stat]: 0 }));
    setAvailableScores(prev => [...prev, currentScore].sort((a, b) => b - a));
  };

  const isComplete = name.trim() !== '' && availableScores.length === 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isComplete || isSubmitting) return;
    await onComplete({ name, race, class: charClass, stats: scores });
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto p-6 bg-zinc-900 rounded-2xl border border-zinc-800 shadow-xl text-zinc-100"
    >
      <h2 className="text-2xl font-bold mb-6 text-center text-brand-400">Create Your Character</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Character Name</label>
            <input 
              type="text" 
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none"
              placeholder="Thorin..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Race</label>
            <select 
              value={race} 
              onChange={e => setRace(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none"
            >
              {RACES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-400 mb-1">Class</label>
            <select 
              value={charClass} 
              onChange={e => setCharClass(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 focus:ring-2 focus:ring-brand-500 outline-none"
            >
              {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-3 text-zinc-300">Ability Scores (Standard Array)</h3>
          
          <div className="mb-4 p-3 bg-zinc-950 rounded-xl border border-zinc-800 flex flex-wrap gap-2 items-center">
            <span className="text-sm text-zinc-500 mr-2">Available:</span>
            {availableScores.length === 0 ? (
              <span className="text-sm text-brand-500">All assigned!</span>
            ) : (
              availableScores.map((score, i) => (
                <div key={i} className="px-3 py-1 bg-zinc-800 rounded-lg text-sm font-bold text-zinc-300">
                  {score}
                </div>
              ))
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Object.entries(scores).map(([stat, val]) => (
              <div key={stat} className="bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-bold text-zinc-400">{stat}</span>
                  {val !== 0 && (
                    <button 
                      type="button" 
                      onClick={() => unassignScore(stat)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Reset
                    </button>
                  )}
                </div>
                
                {val === 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {Array.from(new Set(availableScores)).map(score => (
                      <button
                        key={score}
                        type="button"
                        onClick={() => assignScore(stat, score as number)}
                        className="px-2 py-1 bg-zinc-800 hover:bg-brand-600 rounded text-xs transition-colors"
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-2xl font-black text-center text-brand-400 py-1">
                    {val}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <button 
          type="submit" 
          disabled={!isComplete || isSubmitting}
          className="w-full py-3 bg-brand-600 hover:bg-brand-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white rounded-xl font-bold transition-colors"
        >
          Join Adventure
        </button>
      </form>
    </motion.div>
  );
}
