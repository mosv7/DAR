import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/cairo'
import { arabic } from '@dar/i18n'
import './style.css'
import App from './App'
function mount() {
  createRoot(document.getElementById('root')!).render(<App />)
}
if (arabic && document.fonts)
  void document.fonts.load('600 14px "Cairo Variable"', 'دار 12').then(mount, mount)
else mount()
