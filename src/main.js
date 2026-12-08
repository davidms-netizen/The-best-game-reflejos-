import './style.css';
import { Game } from './core/Game.js';

try {
  new Game();
} catch (error) {
  console.error('No se pudo iniciar LOS REFLEJOS.', error);
  const loadingText = document.querySelector('#texto-carga');
  if (loadingText) loadingText.textContent = 'No se pudo iniciar el juego. Comprueba que tu navegador admita WebGL.';
}
