import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Source map'leri TAMAMEN kapat - kaynak kodu gizlemek için kritik
    sourcemap: false,
    // Minify ile kodu oku-anlaşılmaz hale getir
    minify: 'terser',
    terserOptions: {
      compress: {
        // Konsol loglarını production'da kaldır (bilgi sızıntısı önle)
        drop_console: true,
        drop_debugger: true,
        // Ölü kodu kaldır
        dead_code: true,
        // Değişken adlarını küçült
        passes: 3,
      },
      mangle: {
        // Tüm değişken/fonksiyon adlarını karıştır
        toplevel: true,
        // Property adlarını da karıştır
        properties: false, // true yapılırsa bazı kütüphaneler bozulabilir
      },
      format: {
        // Yorumları kaldır (ipucu vermesin)
        comments: false,
      },
    },
    rollupOptions: {
      output: {
        // Dosya adlarına hash ekle (tahmin edilmesin)
        entryFileNames: 'assets/[hash].js',
        chunkFileNames: 'assets/[hash].js',
        assetFileNames: 'assets/[hash].[ext]',
        manualChunks: (id: string) => {
          if (id.includes('framer-motion')) return 'vendor-motion';
          if (id.includes('crypto-js') || id.includes('bcryptjs')) return 'vendor-crypto';
          if (id.includes('convex') || id.includes('@convex-dev')) return 'vendor-convex';
        },
      },
    },
    // Chunk boyutu uyarısını artır
    chunkSizeWarningLimit: 1000,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
})
