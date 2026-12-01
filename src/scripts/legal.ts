// The tabs of the small print: Risk, Privacy, Terms.
import { all, byId } from './dom';
import { getState, go } from './store';

function select(tabs: HTMLElement[], index: number, focus = false): void {
  tabs.forEach((tab, position) => {
    const chosen = position === index;
    tab.setAttribute('aria-selected', String(chosen));
    tab.tabIndex = chosen ? 0 : -1;
    byId(tab.getAttribute('aria-controls')!).hidden = !chosen;
  });
  byId('legalTabs').style.setProperty('--index', String(index));
  if (focus) tabs[index].focus();
}

export function initLegal(): void {
  const tabs = all<HTMLElement>('#legalTabs [role="tab"]');

  tabs.forEach((tab, index) => tab.addEventListener('click', () => select(tabs, index)));

  // Left and right arrows move between tabs, as a tab list should.
  byId('legalTabs').addEventListener('keydown', (event) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    const current = tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    select(tabs, (current + step + tabs.length) % tabs.length, true);
  });

  byId('legalClose').addEventListener('click', () => go(getState().back));
}
