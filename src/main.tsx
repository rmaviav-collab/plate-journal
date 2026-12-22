import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerPwa } from './app/pwa';
import { Root } from './app/Root';
import './styles/global.css';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

createRoot(root).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);

void registerPwa();
