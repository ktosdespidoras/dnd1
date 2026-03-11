# Deployment to Vercel

## Prerequisites

- Vercel account (free tier available)
- Vercel CLI installed: `npm i -g vercel`

## Environment Variables

Set these in Vercel Dashboard (Project Settings → Environment Variables):

### Required:
```
# Pusher credentials for real-time communication
VITE_PUSHER_KEY=your_pusher_key
VITE_PUSHER_CLUSTER=your_pusher_cluster
PUSHER_APP_ID=your_pusher_app_id
PUSHER_SECRET=your_pusher_secret

# Database URL (PostgreSQL)
DATABASE_URL=your_postgres_connection_string
# or
POSTGRES_URL=your_postgres_connection_string
```

### Optional:
```
NODE_ENV=production
```

## Deploy Steps

### 1. Connect to Vercel

```bash
# Login to Vercel
vercel login

# Link project
vercel link
```

### 2. Configure Project

Vercel will auto-detect this as a Vite project.

**Build Command:** `npm run build`
**Output Directory:** `dist`
**Install Command:** `npm install`

### 3. Deploy

```bash
# Preview deployment
vercel

# Production deployment
vercel --prod
```

## Important Notes

### Serverless Function Limits

- **Max Duration:** 30 seconds (configured in `vercel.json`)
- **Memory:** 512 MB
- **Bundle Size:** API function should be under 50 MB

### Database Connection

The app uses Supabase PostgreSQL. Make sure:
1. Connection string includes SSL mode
2. Database allows connections from Vercel IPs
3. Connection pooling is enabled for better performance

### Pusher Configuration

- Use **Pusher Channels** (not Beams)
- Enable **Client Events** if needed
- Set correct cluster (eu, us2, us3, ap1, ap2)

### Common Issues

#### 1. "Module not found: dotenv"
- Fixed: dotenv is now loaded conditionally for local dev only
- Vercel automatically injects environment variables

#### 2. "Database connection failed"
- Check DATABASE_URL format
- Ensure SSL is enabled: `?sslmode=require`
- Verify database allows external connections

#### 3. "Pusher error: Authentication failed"
- Verify all 4 Pusher variables are set
- Check cluster matches your app's region
- Ensure app keys haven't expired

#### 4. "Function invocation failed"
- Check function logs in Vercel Dashboard
- Verify maxDuration is sufficient (30s default)
- Consider upgrading to Pro plan for longer execution

## Monitoring

### View Logs
```bash
vercel logs
```

### Real-time Logs
```bash
vercel logs --follow
```

## Performance Optimization

1. **Enable Edge Caching** - Static assets are automatically cached
2. **Database Connection Pooling** - Already configured in `src/lib/db.ts`
3. **Compression** - Vercel automatically compresses responses
4. **CDN** - All static assets served via Vercel's global CDN

## Rollback

```bash
# List deployments
vercel ls

# Rollback to previous
vercel rollback [deployment-url]
```

## Local Testing (Production-like)

```bash
# Build for production
npm run build

# Preview production build locally
npm run preview
```

## Troubleshooting

### Check Function Logs
1. Go to Vercel Dashboard
2. Select your project
3. Click "Functions" tab
4. Select the function to view logs

### Debug Mode
Add to environment variables:
```
DEBUG=true
```

Then check logs for detailed error messages.

### SSL Certificate Issues
If using self-signed certs locally:
```bash
export NODE_TLS_REJECT_UNAUTHORIZED=0
```

⚠️ **Never commit `.env.local` to git!**
