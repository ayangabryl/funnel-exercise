// Keeps the page the height of what is actually visible, so the button never ends up under the phone's keyboard.
// Android shrinks the page itself (see the viewport meta in Base.astro); iOS does not, so it is measured here.
import { byId } from './dom';

// A visible area this much shorter than the window means a keyboard, not a toolbar sliding in.
const KEYBOARD_MIN_HEIGHT = 150;

export function initViewport(): void {
  const viewport = window.visualViewport;
  if (!viewport) return;

  const update = () => {
    const page = byId('page');
    const keyboardOpen = window.innerHeight - viewport.height > KEYBOARD_MIN_HEIGHT;
    page.toggleAttribute('data-keyboard', keyboardOpen);
    if (keyboardOpen) {
      document.documentElement.style.setProperty('--viewport-height', `${viewport.height}px`);
      // iOS scrolls the page up behind the keyboard; put it back so the film strip stays on screen.
      window.scrollTo(0, 0);
    } else {
      document.documentElement.style.removeProperty('--viewport-height');
    }
  };

  viewport.addEventListener('resize', update);
  viewport.addEventListener('scroll', update);
}
