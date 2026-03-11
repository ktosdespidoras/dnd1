import pg from 'pg';

const { Pool } = pg;

let pool: pg.Pool | null = null;

const getPool = () => {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!connectionString) {
      const errorMsg = 'DATABASE_URL or POSTGRES_URL is not defined in environment variables';
      console.error(errorMsg);
      throw new Error(errorMsg);
    }

    // Vercel serverless compatibility
    // Disable SSL for local, enable for production with proper settings
    const isLocal = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');

    console.log('Creating database pool. Local:', isLocal);

    pool = new Pool({
      connectionString,
      // For serverless, we need to allow connection reuse
      max: 10, // Maximum pool size
      idleTimeoutMillis: 30000, // Close idle connections after 30s
      connectionTimeoutMillis: 5000, // Fail fast if can't connect
      ssl: isLocal ? false : {
        rejectUnauthorized: false
      }
    });

    // Handle pool errors
    pool.on('error', (err) => {
      console.error('Unexpected database pool error:', err);
    });

    pool.on('connect', () => {
      console.log('New database client connected');
    });

    pool.on('remove', () => {
      console.log('Database client removed from pool');
    });
  }
  return pool;
};

export const db = {
  query: async (text: string, params?: any[]) => {
    const start = Date.now();
    try {
      const result = await getPool().query(text, params);
      const duration = Date.now() - start;
      console.log('Query executed:', { text, duration, rows: result.rowCount });
      return result;
    } catch (error: any) {
      console.error('Database query error:', {
        text,
        error: error.message,
        code: error.code
      });
      throw error;
    }
  },
  init: async () => {
    const client = await getPool().connect();
    try {
      console.log('Database client connected for initialization');
      await client.query(`
        CREATE TABLE IF NOT EXISTS rooms (
          id TEXT PRIMARY KEY,
          name TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          room_id TEXT,
          name TEXT,
          character_data TEXT,
          FOREIGN KEY(room_id) REFERENCES rooms(id)
        );
        CREATE TABLE IF NOT EXISTS messages (
          id TEXT PRIMARY KEY,
          room_id TEXT,
          user_id TEXT,
          content TEXT,
          type TEXT,
          image_url TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(room_id) REFERENCES rooms(id)
        );
      `);
      console.log('Database tables initialized successfully');
    } catch (error: any) {
      console.error('Database initialization error:', error);
      throw error;
    } finally {
      client.release();
      console.log('Database client released after initialization');
    }
  }
};
