import '../css/app.css';

import { createRoot } from 'react-dom/client';
import MiniApp from './MiniApp/App';

createRoot(document.getElementById('miniapp')!).render(<MiniApp />);
