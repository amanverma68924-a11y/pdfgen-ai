import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks: {
          pdfjs: ['pdfjs-dist'],
          pdflib: ['pdf-lib'],
          jspdf: ['jspdf', 'jspdf-autotable'],
          office: ['mammoth', 'xlsx', 'jszip'],
        },
      },
    },
  },
  optimizeDeps: {
    include: ['pdf-lib', 'jspdf', 'jszip', 'mammoth', 'xlsx'],
  },
});
