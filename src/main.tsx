import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { initAnalytics } from './analytics/track';
import './index.css';

initAnalytics();

createRoot(document.getElementById('root')!).render(<App />);
