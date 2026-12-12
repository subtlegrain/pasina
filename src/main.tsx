import { render } from 'preact';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import '@fontsource/noto-sans-devanagari/latin-400.css';
import '@fontsource/noto-sans-devanagari/latin-700.css';
import './styles.css';
import { App } from './app';
import { setLang } from './i18n';

// Apply the saved language and text size before first paint to avoid a flash.
try {
  const ui = JSON.parse(localStorage.getItem('pasina.ui') || '{}');
  if (ui.lang === 'en') setLang('en');
  if (ui.large) document.documentElement.classList.add('large');
} catch { /* storage blocked */ }

render(<App />, document.getElementById('app')!);
