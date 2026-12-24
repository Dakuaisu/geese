import { createRoot } from 'react-dom/client';
import { App } from './app';
import { watchKeyboard } from './play/keys';
import { Broken } from './screens/Broken';
import { listenForFirstTap } from './sound/player';
import './styles/base.css';
import './styles/room.css';
import './styles/desk.css';
import './styles/toys.css';
import './styles/screens.css';
import './styles/calm.css';
import { Sprites } from './ui/Art';
import { Toast } from './ui/Toast';
import { watchLayout } from './ui/layout';

watchLayout();
watchKeyboard();
listenForFirstTap();

const root = document.getElementById('root');
if (root) createRoot(root).render(<><Sprites /><Broken><App /></Broken><Toast /></>);
