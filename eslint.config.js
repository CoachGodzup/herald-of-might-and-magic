import js from '@eslint/js';
import html from 'eslint-plugin-html';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
  { ignores: ['assets/**', 'node_modules/**'] },
  js.configs.recommended,
  // Pagine e script del gioco: girano nel browser, senza moduli
  {
    files: ['mock/**/*.{js,html}', 'campioni/**/*.html'],
    plugins: { html },
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.browser, Capo: 'readonly', Campioni: 'readonly', HeraldAudio: 'readonly', icona: 'readonly', ICONE: 'readonly' }
    }
  },
  // Test e strumenti: girano in Node, ma passano funzioni da eseguire nella pagina
  {
    files: ['tests/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: { sourceType: 'module', globals: { ...globals.node, ...globals.browser, HeraldAudio: 'readonly' } }
  },
  prettier
];
