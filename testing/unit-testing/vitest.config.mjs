import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localModules = path.resolve(__dirname, 'node_modules');
const frontendModules = path.resolve(__dirname, '../../frontend/node_modules');

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      react: path.join(localModules, 'react'),
      'react/jsx-runtime': path.join(localModules, 'react/jsx-runtime.js'),
      'react/jsx-dev-runtime': path.join(localModules, 'react/jsx-dev-runtime.js'),
      'react-dom': path.join(localModules, 'react-dom'),
      'react-dom/client': path.join(localModules, 'react-dom/client.js'),
      'react-dom/test-utils': path.join(localModules, 'react-dom/test-utils.js'),
      'lucide-react': path.join(frontendModules, 'lucide-react'),
      'react-hot-toast': path.join(frontendModules, 'react-hot-toast'),
      axios: path.join(frontendModules, 'axios'),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
    reporters: ['default', 'json'],
    outputFile: {
      json: './reports/unit-results.json',
    },
    coverage: {
      provider: 'v8',
      clean: false,
      reportsDirectory: './reports/coverage',
      reporter: ['text', 'html', 'json-summary'],
      allowExternal: true,
      include: [
        '**/frontend/src/components/Avatar.jsx',
        '**/frontend/src/components/LoadingSpinner.jsx',
        '**/frontend/src/components/Modal.jsx',
        '**/frontend/src/components/CodeExecutionPanel.jsx',
        '**/frontend/src/services/languages.js',
        '**/frontend/src/services/serverConfig.js',
      ],
    },
  },
});
