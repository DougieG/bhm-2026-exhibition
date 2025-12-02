import { defineConfig } from 'vite';
import { saveConfigPlugin } from './vite-plugin-save-config';

export default defineConfig({
  plugins: [saveConfigPlugin()],
  server: {
    port: 5173,
  },
});
