import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  resolve: {
    alias: {
      '@supabase/storage-js': fileURLToPath(
        new URL('./src/shims/supabase-storage-js.js', import.meta.url)
      ),
    },
  },
  plugins: [react()],
  build: {
    rollupOptions: {},
  },
  optimizeDeps: {
    include: [
      '@supabase/supabase-js',
      '@supabase/auth-js',
      '@supabase/postgrest-js',
      '@supabase/functions-js',
      '@supabase/realtime-js',
    ],
    esbuildOptions: {
      supported: {
        bigint: true,
      },
    },
  },
})
