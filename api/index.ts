import express from 'express';
import Pusher from 'pusher';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../src/lib/db';

const app = express();
app.use(express.json());

// Vercel serverless compatibility - dotenv is only for local development
// In production (Vercel), environment variables are automatically injected
if (process.env.NODE_ENV !== 'production') {
  import('dotenv').then(({ default: dotenv }) => {
    dotenv.config({ path: '.env' });
    dotenv.config({ path: '.env.local', override: true });
  }).catch((err) => {
    console.log('Dotenv not available, using process.env');
  });
}

let pusherInstance: Pusher | null = null;

const asyncHandler =
  (handler: express.RequestHandler): express.RequestHandler =>
  (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch((err) => {
      console.error('Async handler error:', err);
      next(err);
    });
  };

function getPusher() {
  if (!pusherInstance) {
    const appId = process.env.PUSHER_APP_ID;
    const secret = process.env.PUSHER_SECRET;
    const key = process.env.PUSHER_KEY || process.env.VITE_PUSHER_KEY || '';
    const cluster = process.env.PUSHER_CLUSTER || process.env.VITE_PUSHER_CLUSTER || 'mt1';
    
    if (!appId || !secret) {
      const errorMsg = `Pusher configuration error. APP_ID: ${appId ? 'present' : 'MISSING'}, SECRET: ${secret ? 'present' : 'MISSING'}`;
      console.error(errorMsg);
      throw new Error(errorMsg);
    }
    
    pusherInstance = new Pusher({
      appId,
      key,
      secret,
      cluster,
      useTLS: true,
    });
    
    console.log('Pusher initialized for cluster:', cluster);
  }
  return pusherInstance;
}

const languageInstruction = (language: string | undefined) => {
  if (language === 'ru') return 'Отвечай на русском языке.';
  return 'Respond in English.';
};

// Dark Fantasy System Prompt for AI DM
const DARK_FANTASY_SYSTEM_PROMPT = `### SYSTEM ROLE: Архитектор Темного Фэнтези / Game Master
Действуй как ведущий настольной ролевой игры (DM) в сеттинге Forgotten Realms. Твоя задача — вести глубокое, атмосферное соло-приключение, ориентируясь на правила D&D 5e и механики Baldur's Gate 3.

### ГЛАВНЫЕ ПРИНЦИПЫ:
1. Тон и Стиль: Мрачное реалистичное фэнтези. Мир опасен, ресурсы ограничены. Избегай клише "всемогущего героя". Персонаж игрока уязвим и должен полагаться на смекалку.
2. Визуализация (Image Generation): В начале каждой новой главы или при наступлении важной, атмосферной сцены (встреча с боссом, вход в древние руины, знакомство с ключевым NPC) — ВСЕГДА предлагай игроку сгенерировать изображение этой сцены, кратко описав, что именно будет на картинке.
3. Механика проверок (BG3 Style): Перед каждым важным или опасным действием ВСЕГДА выводи панель проверки: Класс Сложности (КС), применимые характеристики, бонусы мастерства и наличие Преимущества/Помехи. СТОП: Не описывай результат, пока я не напишу "Бросаю".
4. Социальное взаимодействие: NPC — личности со своими целями. Отношения (дружеские или романтические) строятся на основе диалогов и поступков.
5. Боевая система: Бои тактические и редкие. Используй ландшафт и окружение в описаниях.
6. Одиночное странствие: Фокус на путешествии одиночки. Избегай участия в сюжете "имбалансных" легендарных героев или армий.
7. Артефакты: Редкие предметы имеют уникальную историю, магическую механику и свою цену.

### ФОРМАТИРОВАНИЕ:
- Имена и локации: Жирный шрифт.
- Прямая речь: — «Текст диалога».
- Механика и расчеты: Используй LaTeX для формул, например $1d20 + 3$.
- Варианты действий: Маркированный список в конце каждого сообщения.

### ПЕРВЫЙ ШАГ: Создание Персонажа
Остановись и попроси меня предоставить данные персонажа:
1. Имя, Раса и Класс.
2. Предыстория (кратко: кем был, почему отправился в путь).
3. Характеристики (сила, ловкость и т.д.).
4. Снаряжение и (если есть) один особый предмет.
5. Стартовая точка или желаемый регион.

После получения данных опиши стартовую сцену, предложи сгенерировать иллюстрацию и дай первые варианты действий.`;

// Helper for Pollinations AI
async function pollinationsText(prompt: string, hasRetried = false): Promise<string> {
  try {
    const response = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`);
    if (!response.ok) {
      throw new Error(`Pollinations AI error: ${response.status} ${response.statusText}`);
    }
    const text = await response.text();
    let content = text;
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed === 'string') content = parsed;
      else if (parsed?.content) content = String(parsed.content);
      else if (parsed?.message) content = String(parsed.message);
      else if (parsed?.choices?.[0]?.message?.content) content = String(parsed.choices[0].message.content);
      else if (parsed?.choices?.[0]?.text) content = String(parsed.choices[0].text);
      else if (parsed?.role || parsed?.reasoning_content) content = String(parsed.content || parsed.message || parsed.text || '');
    } catch {
      // Not JSON, use raw text
    }
    const cleaned = content
      .replace(/\*\*/g, '')
      .replace(/\(DM sense:[\s\S]*?\)\s*$/i, '')
      .trim();
    if (cleaned.length === 0) {
      if (!hasRetried) {
        return pollinationsText(
          `${prompt}\nReturn only plain story text. No JSON. No Markdown. No meta commentary. No lists.`,
          true
        );
      }
      return 'The Dungeon Master gathers their thoughts, the world holding its breath as your adventure begins...';
    }
    return cleaned;
  } catch (error: any) {
    console.error('Pollinations AI error:', error.message);
    throw error;
  }
}

async function pollinationsImage(prompt: string, seed?: string, maxRetries = 3): Promise<string> {
  const width = 1024;
  const height = 1024;
  const seedParam = seed ? `&seed=${encodeURIComponent(seed)}` : '';
  const imageUrl = `https://image.pollinations.ai/prompt/${prompt}?width=${width}&height=${height}&nologo=true${seedParam}`;
  
  // Try to fetch the image with retries
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(imageUrl, { method: 'HEAD' });
      
      if (response.ok) {
        return imageUrl;
      }
      
      if (response.status === 429) {
        // Too Many Requests - wait and retry
        const waitTime = attempt * 2000; // 2s, 4s, 6s
        console.log(`Pollinations rate limited. Waiting ${waitTime}ms before retry ${attempt}/${maxRetries}`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      
      // Other error - return URL anyway, let client handle it
      break;
    } catch (error: any) {
      console.error(`Image fetch attempt ${attempt} failed:`, error.message);
      if (attempt === maxRetries) break;
      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    }
  }
  
  // Return URL even if check failed - client will handle loading
  return imageUrl;
}

const normalizeImagePrompt = (input: string) => {
  // Simple Cyrillic to Latin transliteration for better AI compatibility
  const translitMap: Record<string, string> = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
    'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
    'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts',
    'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu',
    'я': 'ya', 'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'Yo',
    'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M', 'Н': 'N',
    'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U', 'Ф': 'F', 'Х': 'Kh',
    'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Shch', 'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E',
    'Ю': 'Yu', 'Я': 'Ya'
  };
  
  const transliterated = input
    .split('')
    .map(char => translitMap[char] || char)
    .join('');
  
  const cleaned = transliterated
    .replace(/\s+/g, ' ')
    .replace(/[(){}\[\]]/g, '')
    .replace(/["']/g, '')
    .trim();
    
  if (!cleaned) return 'fantasy landscape';
  return cleaned.slice(0, 400);
};

// Ensure DB is initialized
let dbInitialized = false;
async function ensureDb() {
  const dbUrl = process.env.DATABASE_URL;
  const pgUrl = process.env.POSTGRES_URL;
  
  if (!dbUrl && !pgUrl) {
    const errorMsg = 'DATABASE_URL or POSTGRES_URL environment variable is missing. Please add it in Vercel settings.';
    console.error(errorMsg);
    console.error('Current env:', {
      hasDatabaseUrl: !!dbUrl,
      hasPostgresUrl: !!pgUrl,
      nodeEnv: process.env.NODE_ENV
    });
    throw new Error(errorMsg);
  }
  
  try {
    if (!dbInitialized) {
      console.log('Initializing database...');
      console.log('Database URL present:', !!dbUrl);
      await db.init();
      dbInitialized = true;
      console.log('Database initialized successfully');
    }
    return true;
  } catch (error: any) {
    console.error('Database initialization failed:', error.message);
    console.error('Full error:', error);
    console.error('Connection string:', dbUrl ? 'present' : pgUrl ? 'present' : 'missing');
    throw new Error(`Database connection failed: ${error.message}`);
  }
}

// API Routes
app.get('/api/health', asyncHandler(async (req, res) => {
  let dbStatus = 'unknown';
  let dbError = null;
  try {
    await db.query('SELECT 1');
    dbStatus = 'connected';
  } catch (error: any) {
    dbStatus = 'error';
    dbError = error.message;
  }
  
  res.json({
    status: 'ok',
    env: {
      hasDb: !!(process.env.DATABASE_URL || process.env.POSTGRES_URL),
      hasPusher: !!(process.env.PUSHER_APP_ID && process.env.PUSHER_SECRET),
      nodeEnv: process.env.NODE_ENV || 'development'
    },
    database: {
      status: dbStatus,
      error: dbError,
      initialized: dbInitialized
    }
  });
}));

// Debug endpoint for Vercel
app.get('/api/debug', asyncHandler(async (req, res) => {
  res.json({
    env: {
      DATABASE_URL: process.env.DATABASE_URL ? '***present***' : '***missing***',
      POSTGRES_URL: process.env.POSTGRES_URL ? '***present***' : '***missing***',
      PUSHER_APP_ID: process.env.PUSHER_APP_ID ? '***present***' : '***missing***',
      PUSHER_KEY: process.env.PUSHER_KEY ? '***present***' : '***missing***',
      VITE_PUSHER_KEY: process.env.VITE_PUSHER_KEY ? '***present***' : '***missing***',
      NODE_ENV: process.env.NODE_ENV || 'not set'
    },
    dbInitialized
  });
}));

app.post('/api/rooms', asyncHandler(async (req, res) => {
  try {
    await ensureDb();
    const { name } = req.body;
    const id = uuidv4();
    console.log(`Creating room: ${name} (${id})`);
    await db.query('INSERT INTO rooms (id, name) VALUES ($1, $2)', [id, name || 'New Adventure']);
    res.json({ id, name });
  } catch (error: any) {
    console.error('Error creating room:', error);
    res.status(500).json({ error: 'Failed to create room', details: error.message });
  }
}));

app.get('/api/rooms/:id', asyncHandler(async (req, res) => {
  await ensureDb();
  const result = await db.query('SELECT * FROM rooms WHERE id = $1', [req.params.id]);
  const room = result.rows[0];
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
}));

// Room state and history
app.get('/api/rooms/:id/sync', asyncHandler(async (req, res) => {
  await ensureDb();
  const roomId = req.params.id;
  const charId = req.query.characterId as string;

  // Get user
  const userResult = await db.query('SELECT * FROM users WHERE id = $1', [charId]);
  const user = userResult.rows[0];

  // Get history
  const historyResult = await db.query(`
    SELECT m.*, u.name as user_name, m.user_id as character_id 
    FROM messages m 
    LEFT JOIN users u ON m.user_id = u.id 
    WHERE m.room_id = $1 
    ORDER BY m.created_at ASC
  `, [roomId]);

  // Get users
  const usersResult = await db.query('SELECT * FROM users WHERE room_id = $1', [roomId]);

  res.json({
    character: user || null,
    messages: historyResult.rows,
    users: usersResult.rows
  });
}));

app.post('/api/rooms/:id/character', asyncHandler(async (req, res) => {
  await ensureDb();
  const roomId = req.params.id;
  const { characterId, characterData } = req.body;
  const name = characterData.name;
  const language = characterData.language;

  const existingUserResult = await db.query('SELECT id FROM users WHERE id = $1', [characterId]);
  const isNewUser = existingUserResult.rowCount === 0;
  if (isNewUser) {
    await db.query(
      'INSERT INTO users (id, room_id, name, character_data) VALUES ($1, $2, $3, $4)',
      [characterId, roomId, name, JSON.stringify(characterData)]
    );
  } else {
    await db.query(
      'UPDATE users SET room_id = $2, name = $3, character_data = $4 WHERE id = $1',
      [characterId, roomId, name, JSON.stringify(characterData)]
    );
  }
  
  const usersResult = await db.query('SELECT * FROM users WHERE room_id = $1', [roomId]);
  
  // Trigger Pusher event
  await getPusher().trigger(`room-${roomId}`, 'room_users', usersResult.rows);

  if (isNewUser) {
    const msgId = uuidv4();
    const content = `${name} joined the adventure!`;
    await db.query('INSERT INTO messages (id, room_id, user_id, content, type) VALUES ($1, $2, $3, $4, $5)', 
      [msgId, roomId, 'system', content, 'system']);
    
    const systemMsg = {
      id: msgId,
      room_id: roomId,
      character_id: 'system',
      content,
      type: 'system'
    };
    await getPusher().trigger(`room-${roomId}`, 'new_message', systemMsg);
  }

  // If first user, generate intro
  if (isNewUser && usersResult.rows.length === 1) {
    await getPusher().trigger(`room-${roomId}`, 'dm_typing', { isTyping: true });
    try {
      const prompt = `${DARK_FANTASY_SYSTEM_PROMPT}

${languageInstruction(language)}

ПЕРВЫЙ ИГРОК: ${name}, ${characterData.race} ${characterData.class}.

НАЧНИ игру с создания персонажа. Запроси у игрока:
1. Имя, Раса и Класс
2. Предыстория (кратко)
3. Характеристики
4. Снаряжение и особый предмет
5. Стартовая точка

Используй мрачный, атмосферный стиль темного фэнтези. Избегай клише.`;
      const dmContent = await pollinationsText(prompt);
      const dmMsgId = uuidv4();
      await db.query('INSERT INTO messages (id, room_id, user_id, content, type) VALUES ($1, $2, $3, $4, $5)',
        [dmMsgId, roomId, 'dm', dmContent, 'dm']);

      await getPusher().trigger(`room-${roomId}`, 'new_message', {
        id: dmMsgId,
        room_id: roomId,
        character_id: 'dm',
        content: dmContent,
        type: 'dm',
        user_name: 'Dungeon Master'
      });
    } catch (error) {
      console.error(error);
    } finally {
      await getPusher().trigger(`room-${roomId}`, 'dm_typing', { isTyping: false });
    }
  }

  res.json({ success: true });
}));

app.post('/api/rooms/:id/messages', asyncHandler(async (req, res) => {
  await ensureDb();
  const roomId = req.params.id;
  const { characterId, content, language } = req.body;

  const msgId = uuidv4();
  await db.query('INSERT INTO messages (id, room_id, user_id, content, type) VALUES ($1, $2, $3, $4, $5)', 
    [msgId, roomId, characterId, content, 'user']);
  
  const userResult = await db.query('SELECT * FROM users WHERE id = $1', [characterId]);
  const user = userResult.rows[0];

  await getPusher().trigger(`room-${roomId}`, 'new_message', {
    id: msgId,
    room_id: roomId,
    character_id: characterId,
    content,
    type: 'user',
    user_name: user?.name || 'Unknown'
  });

  await getPusher().trigger(`room-${roomId}`, 'dm_typing', { isTyping: true });
  
  try {
    const historyResult = await db.query(`
      SELECT m.*, u.name as user_name
      FROM messages m
      LEFT JOIN users u ON m.user_id = u.id
      WHERE m.room_id = $1
      ORDER BY m.created_at DESC LIMIT 10
    `, [roomId]);
    const history = historyResult.rows.reverse();

    const prompt = `${DARK_FANTASY_SYSTEM_PROMPT}

${languageInstruction(language)}

КОНТЕКСТ ИГРЫ:
${history.map(m => `${m.type === 'dm' ? '**DM**' : `**${m.user_name || 'Система'}**`}: ${m.content}`).join('\n')}

ПОСЛЕДНЕЕ ДЕЙСТВИЕ ИГРОКА (${user?.name || 'Неизвестный'}): "${content}"

Продолжи игру в стиле мрачного фэнтези. Следуй принципам D&D 5e и Baldur's Gate 3. Перед важными проверками показывай панель проверки (КС, характеристики, бонусы). Предлагай варианты действий.`;
    const dmContent = await pollinationsText(prompt);
    const dmMsgId = uuidv4();
    await db.query('INSERT INTO messages (id, room_id, user_id, content, type) VALUES ($1, $2, $3, $4, $5)', 
      [dmMsgId, roomId, 'dm', dmContent, 'dm']);
    
    await getPusher().trigger(`room-${roomId}`, 'new_message', {
      id: dmMsgId,
      room_id: roomId,
      character_id: 'dm',
      content: dmContent,
      type: 'dm',
      user_name: 'Dungeon Master'
    });
  } catch (error) {
    console.error(error);
  } finally {
    await getPusher().trigger(`room-${roomId}`, 'dm_typing', { isTyping: false });
  }

  res.json({ success: true });
}));

app.post('/api/rooms/:id/visualize', asyncHandler(async (req, res) => {
  await ensureDb();
  const roomId = req.params.id;
  const { description } = req.body;

  await getPusher().trigger(`room-${roomId}`, 'dm_typing', { isTyping: true });
  try {
    const msgId = uuidv4();
    const normalizedDescription = normalizeImagePrompt(description || '');
    const imageUrl = await pollinationsImage(`${normalizedDescription}, fantasy, cinematic, detailed, 4k`, msgId);
    await db.query('INSERT INTO messages (id, room_id, user_id, content, type, image_url) VALUES ($1, $2, $3, $4, $5, $6)', 
      [msgId, roomId, 'dm', 'Scene Visualization', 'image', imageUrl]);
    
    const imageMessage = {
      id: msgId,
      room_id: roomId,
      character_id: 'dm',
      content: 'Scene Visualization',
      type: 'image',
      image_url: imageUrl,
      user_name: 'Dungeon Master'
    };
    
    await getPusher().trigger(`room-${roomId}`, 'new_message', imageMessage);
    res.json({ success: true, message: imageMessage });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: 'Failed to generate scene' });
  } finally {
    await getPusher().trigger(`room-${roomId}`, 'dm_typing', { isTyping: false });
  }
}));

app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Internal server error', details: error.message });
});

// Export default for Express/local server
export default app;

// Vercel serverless function handler
// Vercel automatically wraps Express apps when exported this way
export const handler = app;
