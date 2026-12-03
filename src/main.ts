import 'tabulator-tables/dist/css/tabulator.min.css';
import './styles/base.css';
import './styles/chat.css';
import './styles/table.css';
import { ChatApp } from './components/chat-app/chat-app';



const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
    throw new Error('Elemento app non trovato.');
}

new ChatApp(root);
