import { useEffect, useState, useRef, FormEvent } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { pusher } from '../lib/pusher';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Image as ImageIcon, Users, User, LogOut, Loader2, Copy } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import CharacterCreation from '../components/CharacterCreation';
import ThemeSelector from '../components/ThemeSelector';
import MagicalProgressBar from '../components/MagicalProgressBar';

interface Message {
  id: string;
  room_id: string;
  character_id: string;
  content: string;
  type: 'user' | 'dm' | 'image' | 'system';
  image_url?: string;
  user_name?: string;
}

interface CharacterData {
  id: string;
  room_id: string;
  name: string;
  character_data: string;
}

const SceneImage = ({ src, alt }: { src: string; alt: string }) => {
  const [currentSrc, setCurrentSrc] = useState(src);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    setCurrentSrc(src);
    setAttempts(0);
  }, [src]);

  const handleError = () => {
    if (attempts >= 1) return;
    setAttempts(attempts + 1);
    const separator = src.includes('?') ? '&' : '?';
    setCurrentSrc(`${src}${separator}retry=${Date.now()}`);
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      className="w-full h-auto object-cover"
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={handleError}
    />
  );
};

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [users, setUsers] = useState<CharacterData[]>([]);
  const [input, setInput] = useState('');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isDMTyping, setIsDMTyping] = useState(false);
  const [showUsers, setShowUsers] = useState(false);
  const [character, setCharacter] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmittingCharacter, setIsSubmittingCharacter] = useState(false);
  const [imageProgress, setImageProgress] = useState(0);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [uiError, setUiError] = useState<string | null>(null);
  const language = (localStorage.getItem('dnd_language') || 'ru') as 'ru' | 'en';
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const dedupeMessages = (list: Message[]) => {
    const seen = new Set<string>();
    const unique: Message[] = [];
    for (const msg of list) {
      if (seen.has(msg.id)) continue;
      seen.add(msg.id);
      unique.push(msg);
    }
    return unique;
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem('dnd_theme') || 'emerald';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  useEffect(() => {
    if (!roomId) return;

    // Get or create character ID for this room
    const chars = JSON.parse(localStorage.getItem('dnd_chars') || '{}');
    let charId = chars[roomId];
    if (!charId) {
      charId = uuidv4();
      chars[roomId] = charId;
      localStorage.setItem('dnd_chars', JSON.stringify(chars));
    }

    // Initial sync
    const sync = async () => {
      try {
        const res = await fetch(`/api/rooms/${roomId}/sync?characterId=${charId}`);
        if (!res.ok) {
          const contentType = res.headers.get('content-type');
          const errorData = contentType?.includes('application/json') ? await res.json() : null;
          const message = errorData?.details || errorData?.error || `Server error: ${res.status}`;
          throw new Error(message);
        }
        const data = await res.json();
        setCharacter(data.character);
        setMessages(dedupeMessages(data.messages));
        setUsers(data.users);
        setIsLoading(false);
        scrollToBottom();
      } catch (error) {
        console.error('Sync failed', error);
        setIsLoading(false);
      }
    };
    sync();

    // Subscribe to Pusher channel
    const channel = pusher.subscribe(`room-${roomId}`);

    channel.bind('new_message', (message: Message) => {
      setMessages((prev) => dedupeMessages([...prev, message]));
      if (message.type === 'image') setIsGeneratingImage(false);
      scrollToBottom();
    });

    channel.bind('room_users', (roomUsers: CharacterData[]) => {
      setUsers(roomUsers);
    });

    channel.bind('dm_typing', (data: { isTyping: boolean }) => {
      setIsDMTyping(data.isTyping);
      if (data.isTyping) scrollToBottom();
    });

    channel.bind('pusher:connection_error', () => {
      setConnectionError('Connection error. Please refresh the page.');
      console.error('Pusher connection error');
    });

    channel.bind('pusher:subscription_error', (err: any) => {
      setConnectionError('Subscription error. Please refresh the page.');
      console.error('Pusher subscription error:', err);
    });

    return () => {
      pusher.unsubscribe(`room-${roomId}`);
    };
  }, [roomId]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !character) return;

    const chars = JSON.parse(localStorage.getItem('dnd_chars') || '{}');
    const charId = chars[roomId!];

    const currentInput = input;
    setInput('');

    try {
      const res = await fetch(`/api/rooms/${roomId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: charId, content: currentInput, language })
      });
      if (!res.ok) {
        const contentType = res.headers.get('content-type');
        const errorData = contentType?.includes('application/json') ? await res.json() : null;
        const message = errorData?.details || errorData?.error || `Server error: ${res.status}`;
        throw new Error(message);
      }
    } catch (error) {
      console.error('Failed to send message', error);
      setInput(currentInput);
    }
  };

  const handleGenerateScene = async () => {
    const lastContext = messages
      .filter(m => m.type !== 'system')
      .slice(-3)
      .map(m => m.content)
      .join(' ')
      .slice(0, 300);
    if (!lastContext) {
      setUiError('Need some context to generate a scene!');
      setTimeout(() => setUiError(null), 5000);
      return;
    }

    setIsGeneratingImage(true);
    setImageProgress(0);

    // Simulate magical progress
    const progressInterval = setInterval(() => {
      setImageProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + Math.random() * 10;
      });
    }, 300);

    try {
      const res = await fetch(`/api/rooms/${roomId}/visualize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: lastContext })
      });
      if (!res.ok) {
        const contentType = res.headers.get('content-type');
        const errorData = contentType?.includes('application/json') ? await res.json() : null;
        const message = errorData?.details || errorData?.error || `Server error: ${res.status}`;
        
        // Handle rate limiting
        if (res.status === 429 || message?.includes('Too Many Requests') || message?.includes('Queue full')) {
          throw new Error('Image generation is busy. Please wait a few seconds and try again.');
        }
        
        throw new Error(message);
      }
      const data = await res.json();
      setImageProgress(100);
      clearInterval(progressInterval);
      
      // Small delay to show completion
      await new Promise(resolve => setTimeout(resolve, 500));
      
      if (data?.message) {
        setMessages((prev) => dedupeMessages([...prev, data.message]));
        scrollToBottom();
      }
    } catch (error) {
      console.error('Failed to generate scene', error);
      clearInterval(progressInterval);
      setIsGeneratingImage(false);
      setImageProgress(0);
    } finally {
      setIsGeneratingImage(false);
      setImageProgress(0);
    }
  };

  const copyInviteLink = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setUiError('Invite link copied to clipboard!');
    setTimeout(() => setUiError(null), 3000);
  };

  const handleCharacterComplete = async (data: any) => {
    if (isSubmittingCharacter) return;
    const chars = JSON.parse(localStorage.getItem('dnd_chars') || '{}');
    const charId = chars[roomId!];
    
    try {
      setIsSubmittingCharacter(true);
      const res = await fetch(`/api/rooms/${roomId}/character`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ characterId: charId, characterData: { ...data, language } })
      });
      if (!res.ok) {
        const contentType = res.headers.get('content-type');
        const errorData = contentType?.includes('application/json') ? await res.json() : null;
        const message = errorData?.details || errorData?.error || `Server error: ${res.status}`;
        throw new Error(message);
      }
      setCharacter(data);
    } catch (error) {
      console.error('Failed to create character', error);
      setUiError(`Failed to create character: ${(error as Error).message}`);
      setTimeout(() => setUiError(null), 8000);
    } finally {
      setIsSubmittingCharacter(false);
    }
  };

  if (isLoading) {
    return <div className="h-screen flex items-center justify-center bg-zinc-950 text-brand-500"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!character) {
    return (
      <div className="min-h-screen bg-zinc-950 py-12 px-4 relative">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          <ThemeSelector />
        </div>
        <CharacterCreation onComplete={handleCharacterComplete} isSubmitting={isSubmittingCharacter} />
      </div>
    );
  }

  const chars = JSON.parse(localStorage.getItem('dnd_chars') || '{}');
  const myCharId = chars[roomId!];

  return (
    <div className="flex h-screen bg-zinc-950 text-zinc-100 font-sans overflow-hidden">
      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col relative h-full">
        {/* Header */}
        <header className="bg-zinc-900/80 backdrop-blur-md border-b border-zinc-800 p-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white">
              <LogOut className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-semibold text-lg leading-tight">Campaign</h1>
              <button onClick={copyInviteLink} className="text-xs text-zinc-500 hover:text-brand-400 flex items-center gap-1 transition-colors">
                Copy Invite Link <Copy className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeSelector />
            <button
              onClick={() => setShowUsers(!showUsers)}
              className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400 hover:text-white relative"
            >
              <Users className="w-5 h-5" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-brand-500 rounded-full"></span>
            </button>
          </div>
        </header>

        {/* Error Banner */}
        {uiError && (
          <div className="bg-red-900/80 border-b border-red-700 p-3 text-center text-red-100 text-sm">
            {uiError}
            <button onClick={() => setUiError(null)} className="ml-2 underline hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* Connection Error Banner */}
        {connectionError && (
          <div className="bg-red-900/80 border-b border-red-700 p-3 text-center text-red-100 text-sm">
            {connectionError}
            <button onClick={() => window.location.reload()} className="ml-2 underline hover:text-white">
              Refresh
            </button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
          {messages.map((msg) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={msg.id} 
              className={`flex flex-col max-w-3xl mx-auto ${msg.character_id === myCharId ? 'items-end' : 'items-start'} ${msg.type === 'system' ? 'items-center' : ''}`}
            >
              {msg.type === 'system' ? (
                <div className="px-4 py-1 bg-zinc-800/50 rounded-full text-xs text-zinc-400 border border-zinc-800">
                  {msg.content}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-2 mb-1 px-1">
                    <span className="text-xs font-medium text-zinc-500">
                      {msg.type === 'dm' ? 'Dungeon Master' : msg.user_name}
                    </span>
                  </div>
                  
                  {msg.type === 'image' ? (
                    <div className="rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl max-w-2xl w-full">
                      {msg.image_url ? (
                        <div>
                          <SceneImage src={msg.image_url} alt="Scene" />
                          <div className="px-4 py-3 text-xs text-zinc-500 border-t border-zinc-800 bg-zinc-900/50">
                            <a href={msg.image_url} target="_blank" rel="noreferrer">Open image</a>
                          </div>
                        </div>
                      ) : (
                        <div className="p-6 text-sm text-zinc-400 bg-zinc-900">Image unavailable</div>
                      )}
                    </div>
                  ) : (
                    <div className={`px-5 py-3 rounded-2xl ${
                      msg.type === 'dm' 
                        ? 'bg-zinc-900 border border-zinc-800 text-zinc-300 shadow-lg' 
                        : msg.character_id === myCharId 
                          ? 'bg-brand-600 text-white shadow-md' 
                          : 'bg-zinc-800 text-zinc-200'
                    }`}>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          ))}
          
          {isDMTyping && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col max-w-3xl mx-auto items-start"
            >
              <div className="flex items-center gap-2 mb-1 px-1">
                <span className="text-xs font-medium text-zinc-500">Dungeon Master</span>
              </div>
              <div className="px-5 py-4 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-300 shadow-lg flex items-center gap-2">
                <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </motion.div>
          )}

          {isGeneratingImage && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl mx-auto py-4"
            >
              <MagicalProgressBar
                progress={imageProgress}
                message="Summoning visual manifestation..."
                variant="celestial"
              />
            </motion.div>
          )}

          <div ref={messagesEndRef} className="h-4" />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-zinc-950 border-t border-zinc-900">
          <div className="max-w-3xl mx-auto">
            <form onSubmit={handleSend} className="flex items-end gap-2 bg-zinc-900 p-2 rounded-2xl border border-zinc-800 focus-within:ring-2 focus-within:ring-brand-500/50 transition-all">
              <button 
                type="button"
                onClick={handleGenerateScene}
                disabled={isGeneratingImage}
                className="p-3 text-zinc-400 hover:text-brand-400 hover:bg-zinc-800 rounded-xl transition-colors disabled:opacity-50"
                title="Visualize Scene"
              >
                {isGeneratingImage ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImageIcon className="w-5 h-5" />}
              </button>
              <textarea 
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder="What do you do?"
                className="flex-1 bg-transparent border-none resize-none max-h-32 min-h-[44px] py-3 px-2 focus:outline-none text-white placeholder:text-zinc-600"
                rows={1}
              />
              <button 
                type="submit"
                disabled={!input.trim()}
                className="p-3 bg-brand-600 hover:bg-brand-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white rounded-xl transition-colors"
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Sidebar / Drawer for Users */}
      <AnimatePresence>
        {showUsers && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="border-l border-zinc-800 bg-zinc-900 overflow-hidden flex flex-col"
          >
            <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
              <h2 className="font-semibold text-zinc-200">Party Members</h2>
            </div>
            <div className="p-4 space-y-3 overflow-y-auto">
              {users.map(u => {
                const data = u.character_data ? JSON.parse(u.character_data) : null;
                return (
                  <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl bg-zinc-950 border border-zinc-800">
                    <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 border border-zinc-700 shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-zinc-200 truncate">{u.name}</p>
                      {data && (
                        <p className="text-xs text-zinc-500 truncate">{data.race} {data.class}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
