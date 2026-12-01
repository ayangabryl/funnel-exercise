// Drives the transitions in styles/transitions.css: swapping a label, changing a number quietly,
// streaming a sentence in word by word, and shaking a field.

const cssMs = (name: string, fallback: number): number =>
  parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || fallback;

const swapTimers = new WeakMap<HTMLElement, number>();

/** Text states swap: the old text exits up through a blur, the new one enters from below. */
export function swapText(element: HTMLElement, next: string): void {
  if (element.dataset.text === next) return;
  const isFirst = element.dataset.text === undefined;
  element.dataset.text = next;
  if (isFirst || element.textContent === next) return void (element.textContent = next);

  window.clearTimeout(swapTimers.get(element));
  element.classList.add('is-exit');
  swapTimers.set(
    element,
    window.setTimeout(() => {
      element.textContent = next;
      element.classList.remove('is-exit');
      element.classList.add('is-enter-start');
      void element.offsetHeight; // force a reflow so the next change transitions
      element.classList.remove('is-enter-start');
    }, cssMs('--text-swap-dur', 150)),
  );
}

/**
 * Number subtle change: for text that ticks every second (a countdown, a clock).
 * Only the characters that changed cross-fade; `direction` is 1 for a rising number, -1 for a falling one.
 */
export function tickText(element: HTMLElement, next: string, direction: 1 | -1 = -1): void {
  const previous = element.dataset.text;
  if (previous === next) return;
  element.dataset.text = next;

  // Only a clock ticking over is animated digit by digit; a different phrase is simply written.
  const isDigit = (character: string) => character >= '0' && character <= '9';
  const sameShape =
    previous !== undefined &&
    previous.length === next.length &&
    [...next].every((character, index) => character === previous[index] || (isDigit(character) && isDigit(previous[index])));
  element.style.setProperty('--subtle-dir', String(direction));
  element.classList.remove('is-animating');
  element.replaceChildren();

  [...next].forEach((character, index) => {
    if (!sameShape || previous![index] === character) return element.append(character);
    const slot = document.createElement('span');
    slot.className = 't-subtle-slot';
    const old = document.createElement('span');
    old.className = 't-subtle-old';
    old.setAttribute('aria-hidden', 'true');
    old.textContent = previous![index];
    const fresh = document.createElement('span');
    fresh.className = 't-subtle-new';
    fresh.textContent = character;
    slot.append(old, fresh);
    element.append(slot);
  });

  void element.offsetHeight; // force a reflow so the animation replays
  element.classList.add('is-animating');
}

export interface Sentence {
  before: string;
  key: string;
  after: string;
}

/**
 * Streaming text: writes a sentence word by word. The key phrase is wrapped in <mark>,
 * which CSS lights up once the last word has resolved.
 */
export function streamSentence(element: HTMLElement, { before, key, after }: Sentence): void {
  const gap = cssMs('--stream-gap', 60);
  const spans: HTMLElement[] = [];

  const words = (text: string): Node[] =>
    text.split(/(\s+)/).filter(Boolean).map((part) => {
      if (!part.trim()) return document.createTextNode(part);
      const word = document.createElement('span');
      word.className = 't-stream-w';
      word.textContent = part;
      spans.push(word);
      return word;
    });

  const mark = document.createElement('mark');
  const beforeNodes = words(before);
  mark.append(...words(key));
  const afterNodes = words(after);
  mark.style.setProperty('--light-delay', `${spans.length * gap + 120}ms`);

  element.replaceChildren(...beforeNodes, mark, ...afterNodes);
  void element.offsetWidth; // flush, so the words start hidden
  spans.forEach((word, index) => window.setTimeout(() => word.classList.add('is-in'), index * gap));
}

/** Error shake on a field or a consent row. */
export function shake(element: HTMLElement): void {
  element.classList.add('t-input');
  element.classList.remove('is-shaking');
  void element.offsetWidth;
  element.classList.add('is-shaking');
  navigator.vibrate?.(30);
}
