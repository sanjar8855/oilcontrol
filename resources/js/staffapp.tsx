import '../css/app.css';

import { createRoot } from 'react-dom/client';
import StaffApp from './StaffApp/App';

createRoot(document.getElementById('staffapp')!).render(<StaffApp />);
