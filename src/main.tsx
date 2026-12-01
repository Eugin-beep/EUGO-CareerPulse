import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import { CareerPulseProvider } from './context/CareerPulseContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <CareerPulseProvider>
      <App />
    </CareerPulseProvider>
  </ErrorBoundary>
);
