import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0', // Listen on all network interfaces
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/check': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/login': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/register': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/me': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/upload-media': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/request': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/list': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/vet-request': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/approve-vet': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/payment-status': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/farmer-pending-payments': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/vet-pending-verifications': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/upload-payment': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/verify-payment': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/chat-data': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/chat-messages': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/send-chat-message': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/end-chat': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/recent-chats': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/media': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/approved-requests': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/favorite-vets': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/remove-favorite': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/vet-analytics': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        ws: true,
      }
    }
  }
});