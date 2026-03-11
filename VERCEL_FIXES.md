# Vercel Compatibility Fixes

## Summary of Changes

This document lists all fixes made to ensure compatibility with Vercel serverless functions.

### 1. `vercel.json` - Updated Configuration ⚠️ IMPORTANT

**Changes:**
- ❌ Removed `runtime: "nodejs20.x"` - causes error
- ✅ Kept `memory: 512` for API functions
- ✅ Kept `maxDuration: 30` for timeout
- ✅ Removed `env` and `build.env` - not needed

**Final configuration:**
```json
{
  "version": 2,
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api/index" },
    { "source": "/(.*)", "destination": "/index.html" }
  ],
  "functions": {
    "api/index.ts": {
      "maxDuration": 30,
      "memory": 512
    }
  }
}
```

**Why:** Vercel automatically detects Node.js runtime. Explicit `runtime` field causes "Function Runtimes must have a valid version" error.

### 2. `package.json` - Engine Version

**Changes:**
- Changed `"node": ">=18.0.0"` to `"node": "20.x"`
- Updated name to `"ai-dungeon-master"`
- Updated version to `"1.0.0"`
- Added back `"lint": "tsc --noEmit"` script

**Why:** Vercel warns about auto-upgrading major Node.js versions. Specific version prevents unexpected breaks.

### 3. `src/lib/db.ts` - Serverless Database Pool ⚠️ CRITICAL FIX

**Changes:**
- ✅ Added connection pool settings for serverless:
  - `max: 10` - Maximum pool size
  - `idleTimeoutMillis: 30000` - Close idle connections after 30s
  - `connectionTimeoutMillis: 5000` - Fail fast if can't connect
- ✅ Changed `init()` to use `client.connect()` and `client.release()`
- ✅ Added pool error handler with `pool.on('error')`

**Before:**
```typescript
pool = new Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});
```

**After:**
```typescript
pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

pool.on('error', (err) => {
  console.error('Unexpected database pool error:', err);
});
```

**Why:** Serverless functions need connection pooling to reuse connections efficiently. Without proper settings, connections timeout and cause "FUNCTION_INVOCATION_FAILED" errors.

### 4. `api/index.ts` - Better Error Logging

**Changes:**
- ✅ Enhanced `ensureDb()` with detailed logging
- ✅ Added `/api/debug` endpoint for troubleshooting
- ✅ Improved `/api/health` with database status

**New endpoints:**
- `GET /api/health` - Returns DB connection status, env vars, initialization state
- `GET /api/debug` - Returns masked environment variables for debugging

**Why:** Better observability helps diagnose issues in production serverless environment.

### 2. `api/index.ts` - Serverless Compatibility

**Changes:**
- Removed direct `dotenv` import at top level
- Added conditional dotenv loading for local development only
- Added explicit `handler` export for Vercel

**Before:**
```typescript
import dotenv from 'dotenv';
dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local', override: true });
```

**After:**
```typescript
// Vercel serverless compatibility - don't use dotenv in production
// Environment variables are automatically injected by Vercel
if (process.env.NODE_ENV !== 'production') {
  import('dotenv').then(({ default: dotenv }) => {
    dotenv.config({ path: '.env' });
    dotenv.config({ path: '.env.local', override: true });
  }).catch(() => {});
}

// Vercel serverless function handler
export const handler = app;
```

**Why:** 
- Vercel automatically injects environment variables at runtime
- dotenv is not needed in production and can cause module resolution issues
- Explicit handler export ensures Vercel can properly wrap the Express app

### 3. `src/lib/db.ts` - SSL Configuration

**Already fixed:** SSL is disabled for local connections, enabled for production.

```typescript
const isLocal = connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
pool = new Pool({
  connectionString,
  ssl: isLocal ? false : {
    rejectUnauthorized: false
  }
});
```

**Why:** Supabase requires SSL in production but not locally.

### 4. `vite.config.ts` - Already Compatible

No changes needed. The config is already Vercel-compatible.

### 5. `package.json` - Scripts

No changes needed. Vercel uses `npm run build` automatically.

## Files Created

1. **`VERCEL_DEPLOYMENT.md`** - Complete deployment guide
2. **`VERCEL_FIXES.md`** - This file

## Testing Locally

```bash
# Build for production
npm run build

# Test with Vercel CLI
vercel dev

# Or preview the build
npm run preview
```

## Deployment Checklist

- [ ] All environment variables set in Vercel Dashboard
- [ ] Pusher app created and keys added
- [ ] Database connection string configured
- [ ] Database allows connections from Vercel IPs
- [ ] Build completes successfully (`npm run build`)
- [ ] TypeScript check passes (`npm run lint`)

## Common Vercel Errors & Solutions

### Error: "Module not found: dotenv"
**Solution:** Fixed - dotenv is now loaded conditionally.

### Error: "Function invocation failed"
**Solution:** 
1. Check function logs in Vercel Dashboard
2. Verify all environment variables are set
3. Ensure database connection string is correct

### Error: "Database connection failed"
**Solution:**
1. Add `?sslmode=require` to DATABASE_URL
2. Verify database allows external connections
3. Check Supabase firewall settings

### Error: "Build failed"
**Solution:**
1. Run `npm run build` locally first
2. Fix any TypeScript errors
3. Ensure all dependencies are in `package.json`

## Vercel Project Settings

**Framework Preset:** Vite
**Build Command:** `npm run build`
**Output Directory:** `dist`
**Install Command:** `npm install`
**Node Version:** 20.x

## Monitoring

### View Deployment Logs
```bash
vercel logs [deployment-url]
```

### View Function Logs
```bash
vercel logs --follow
```

### Real-time Errors
1. Vercel Dashboard → Project → Functions
2. Click on function to view logs
3. Filter by error level

## Performance Tips

1. **Connection Pooling:** Already configured in `src/lib/db.ts`
2. **CDN Caching:** Automatic for static assets
3. **Function Timeout:** Set to 30s in `vercel.json`
4. **Memory:** 512MB allocated (sufficient for this app)

## Rollback

```bash
# List all deployments
vercel ls

# Rollback to specific deployment
vercel rollback [deployment-url]
```

## Support

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel Functions](https://vercel.com/docs/functions)
- [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables)
