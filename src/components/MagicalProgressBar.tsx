import { motion } from 'motion/react';
import { Sparkles, Flame, Zap, Moon, Sun } from 'lucide-react';

interface MagicalProgressBarProps {
  progress: number;
  message: string;
  variant?: 'arcane' | 'flame' | 'celestial' | 'shadow';
}

const variants = {
  arcane: {
    primary: 'from-emerald-500 via-teal-400 to-cyan-500',
    glow: 'shadow-emerald-500/50',
    icon: Sparkles,
    bg: 'bg-emerald-950/30',
    border: 'border-emerald-500/30',
  },
  flame: {
    primary: 'from-orange-500 via-red-500 to-rose-600',
    glow: 'shadow-orange-500/50',
    icon: Flame,
    bg: 'bg-orange-950/30',
    border: 'border-orange-500/30',
  },
  celestial: {
    primary: 'from-amber-400 via-yellow-500 to-gold-600',
    glow: 'shadow-amber-500/50',
    icon: Sun,
    bg: 'bg-amber-950/30',
    border: 'border-amber-500/30',
  },
  shadow: {
    primary: 'from-violet-600 via-purple-600 to-indigo-700',
    glow: 'shadow-violet-500/50',
    icon: Moon,
    bg: 'bg-violet-950/30',
    border: 'border-violet-500/30',
  },
};

export default function MagicalProgressBar({
  progress,
  message,
  variant = 'arcane',
}: MagicalProgressBarProps) {
  const style = variants[variant];
  const Icon = style.icon;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="w-full max-w-md mx-auto"
    >
      {/* Container with magical glow */}
      <div className={`relative p-6 rounded-2xl ${style.bg} border ${style.border} backdrop-blur-sm`}>
        {/* Corner decorations */}
        <div className="absolute top-2 left-2 w-3 h-3 border-l-2 border-t-2 border-current opacity-50" />
        <div className="absolute top-2 right-2 w-3 h-3 border-r-2 border-t-2 border-current opacity-50" />
        <div className="absolute bottom-2 left-2 w-3 h-3 border-l-2 border-b-2 border-current opacity-50" />
        <div className="absolute bottom-2 right-2 w-3 h-3 border-r-2 border-b-2 border-current opacity-50" />

        {/* Header with icon and message */}
        <div className="flex items-center gap-3 mb-4">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            className={`p-2 rounded-lg bg-gradient-to-br ${style.primary} shadow-lg ${style.glow}`}
          >
            <Icon className="w-5 h-5 text-white" />
          </motion.div>
          <p className="text-sm font-medium text-zinc-300 flex-1">{message}</p>
        </div>

        {/* Progress bar track */}
        <div className="relative h-4 bg-zinc-900/80 rounded-full overflow-hidden border border-zinc-700/50">
          {/* Magical shimmer effect */}
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          />
          
          {/* Progress fill */}
          <motion.div
            className={`h-full bg-gradient-to-r ${style.primary} relative`}
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          >
            {/* Inner glow */}
            <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent" />
            
            {/* Animated particles */}
            <motion.div
              className="absolute right-0 top-1/2 -translate-y-1/2"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              <div className="w-2 h-2 bg-white rounded-full shadow-lg shadow-white/50" />
            </motion.div>
          </motion.div>
        </div>

        {/* Percentage text */}
        <div className="mt-3 flex justify-between items-center text-xs">
          <span className="text-zinc-500">Conjuring magic...</span>
          <motion.span
            key={Math.round(progress)}
            initial={{ scale: 1.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className={`font-bold bg-gradient-to-r ${style.primary} bg-clip-text text-transparent`}
          >
            {Math.round(progress)}%
          </motion.span>
        </div>

        {/* Magical runes decoration */}
        <div className="mt-4 flex justify-center gap-2 opacity-30">
          {['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ'].map((rune, i) => (
            <motion.span
              key={rune}
              initial={{ opacity: 0.2 }}
              animate={{ opacity: [0.2, 0.8, 0.2] }}
              transition={{ duration: 2, delay: i * 0.2, repeat: Infinity }}
              className="text-xs text-zinc-400 font-serif"
            >
              {rune}
            </motion.span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
