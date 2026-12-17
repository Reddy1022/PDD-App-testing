import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker.js?worker';
import App from './App.jsx';
import './styles/index.css';

if (typeof window !== 'undefined') {
  window.MonacoEnvironment = {
    getWorker() {
      return new editorWorker();
    },
  };
  window.monaco = monaco;
}

loader.config({ monaco });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
