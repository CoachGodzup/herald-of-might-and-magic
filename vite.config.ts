import { defineConfig } from 'vite';

export default defineConfig({
  // Relative addresses: the site lives in a subfolder on GitHub Pages
  base: './',
  build: {
    target: 'es2022',
    // Images stay files: inlined, they would weigh a third more and could not be cached
    assetsInlineLimit: 0,
    rolldownOptions: { input: { editor: 'index.html', battle: 'battle.html' } }
  }
});
