// vite.renderer.config.mts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react'; // (or @vitejs/plugin-vue depending on your UI framework)
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(), //
  ],
});