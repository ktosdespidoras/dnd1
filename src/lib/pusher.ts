/// <reference types="vite/client" />
import Pusher from 'pusher-js';

// Frontend Pusher client with error handling
const pusherKey = import.meta.env.VITE_PUSHER_KEY;
const pusherCluster = import.meta.env.VITE_PUSHER_CLUSTER || 'mt1';

// Log configuration status (only in development)
if (import.meta.env.DEV) {
  console.log('Pusher config:', {
    key: pusherKey ? 'present' : 'MISSING',
    cluster: pusherCluster
  });
}

if (!pusherKey) {
  console.error('VITE_PUSHER_KEY is not configured. Pusher will not work. Please add it to .env.local');
}

export const pusher = new Pusher(pusherKey || '', {
  cluster: pusherCluster,
  // Disable logging in production
  disableStats: import.meta.env.PROD,
});

// Connection state logging (only in development)
pusher.connection.bind('state_change', (states: any) => {
  if (import.meta.env.DEV) {
    console.log('Pusher connection state:', states.previous, '->', states.current);
  }
});

pusher.connection.bind('error', (err: any) => {
  console.error('Pusher connection error:', err);
  // In production, you might want to report this to an error tracking service
  if (import.meta.env.PROD) {
    console.error('Pusher error in production - check VITE_PUSHER_KEY and cluster configuration');
  }
});

// Log successful connection
pusher.connection.bind('connected', () => {
  if (import.meta.env.DEV) {
    console.log('Pusher connected successfully');
  }
});

pusher.connection.bind('disconnected', () => {
  if (import.meta.env.DEV) {
    console.log('Pusher disconnected');
  }
});

export default pusher;
