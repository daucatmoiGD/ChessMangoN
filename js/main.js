import { applyAppearance, getSettings, setSetting } from './settings/settings.js';
import { offline } from './core/offline.js';
import { h, clear, toast, fill } from './core/util.js';

const ROUTES = {
  analysis: ['Analysis', () => import('./analysis/view.js')],
  bot: ['Play Bot', () => import('./bot/view.js')],
  coach: ['Coach', () => import('./coach/view.js')],
  openings: ['Openings', () => import('./openings/view.js')],
  puzzles: ['Puzzles', () => import('./puzzles/view.js')],
  settings: ['Settings', () => import('./settings/view.js')],
};

const ICONS = {
  bot: '<path d="M12 3.5c-2.3 0-4 1.8-4 4.1v1.1h8V7.6c0-2.3-1.7-4.1-4-4.1Z"/><path d="M6.3 10.2h11.4l1.2 8.2a2 2 0 0 1-2 2.3H9.1a2 2 0 0 1-2-2.3l1.2-8.2Z"/><path d="M9.5 14h.01M14.5 14h.01M10 17.2h4M12 3.5V2"/>',
  coach: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-3 2v-5.2A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8.5 11.5h.01M12.5 11.5h.01M16.5 11.5h.01"/>',
  analysis: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5M10.8 7v7.6M7 10.8h7.6"/>',
  openings: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h8M8 10h6"/>',
  puzzles: '<path d="M9 4.5a2.5 2.5 0 1 1 5 0V7h3a2 2 0 0 1 2 2v3h-2.5a2.5 2.5 0 1 0 0 5H19v1.5a2 2 0 0 1-2 2h-3v-2.5a2.5 2.5 0 1 0-5 0V20H7a2 2 0 0 1-2-2v-3H7.5a2.5 2.5 0 1 0 0-5H5V9a2 2 0 0 1 2-2h2V4.5Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4L7.1 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z"/>',
};

function icon(name) {
  const node = h('svg', { class: 'nav-icon', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  node.innerHTML = ICONS[name] || ICONS.analysis;
  return node;
}

applyAppearance();
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
  if (getSettings().appearance.theme === 'system') applyAppearance();
});
const main = document.getElementById('app');
const nav = document.getElementById('nav');
const title = document.getElementById('page-title');
const sidebar = document.getElementById('app-sidebar');
const menuButton = document.getElementById('mobile-menu-button');
const scrim = document.getElementById('sidebar-scrim');
let cleanup = null, turn = 0;

const GROUPS = [
  ['PLAY', ['bot', 'coach']],
  ['STUDY', ['analysis', 'openings', 'puzzles']],
  ['YOU', ['settings']],
];

function closeSidebar() {
  document.body.classList.remove('sidebar-open');
  menuButton?.setAttribute('aria-expanded', 'false');
}
function openSidebar() {
  document.body.classList.add('sidebar-open');
  menuButton?.setAttribute('aria-expanded', 'true');
}

async function route() {
  const [name, param] = location.hash.slice(1).split('/');
  const key = ROUTES[name] ? name : 'analysis';
  main.dataset.page = key;
  const my = ++turn;
  title.textContent = ROUTES[key][0];
  nav.replaceChildren(...GROUPS.map(([groupName, keys]) => h('div', { class: 'nav-group' },
    h('div', { class: 'nav-group-title' }, groupName),
    ...keys.map((id) => {
      const [label] = ROUTES[id];
      return h('a', { href: `#${id}`, class: id === key ? 'active' : '', 'aria-current': id === key ? 'page' : null },
        icon(id), h('span', { class: 'nav-label' }, label), id === 'bot' ? h('span', { class: 'nav-arrow', 'aria-hidden': 'true' }, '↗') : null);
    }))));
  document.title = `${ROUTES[key][0]} · ChessMango`;
  closeSidebar();
  try {
    const view = await ROUTES[key][1]();
    if (my !== turn) return;
    cleanup?.(); cleanup = null;
    clear(main);
    cleanup = view.mount(main, param);
  } catch (e) {
    console.error(e);
    fill(main, h('p', { class: 'error' }, `This page could not be loaded: ${e.message}. If you are offline, open ChessMango once while online first.`));
  }
}
addEventListener('hashchange', route);
menuButton?.addEventListener('click', () => document.body.classList.contains('sidebar-open') ? closeSidebar() : openSidebar());
document.getElementById('sidebar-close')?.addEventListener('click', closeSidebar);
scrim?.addEventListener('click', closeSidebar);

const online = document.getElementById('online');
const showOnline = () => {
  online.textContent = navigator.onLine ? 'Online' : 'Offline';
  online.closest('.sidebar-status')?.classList.toggle('off', !navigator.onLine);
};
addEventListener('online', showOnline); addEventListener('offline', showOnline);
showOnline();

const themeButton = document.getElementById('theme-toggle');
const refreshThemeButton = () => {
  const light = document.documentElement.dataset.theme === 'light';
  const label = light ? 'Dark mode' : 'Light mode';
  themeButton?.querySelector('.theme-toggle-label') && (themeButton.querySelector('.theme-toggle-label').textContent = label);
  themeButton?.setAttribute('aria-label', `Switch to ${label.toLowerCase()}`);
  themeButton?.setAttribute('title', `Switch to ${label.toLowerCase()}`);
  const svg = light
    ? '<circle cx="12" cy="12" r="3.5"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>'
    : '<path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z"/>';
  const iconBox = themeButton?.querySelector('.theme-toggle-icon');
  if (iconBox) {
    const iconNode = h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
    iconNode.innerHTML = svg;
    iconBox.replaceChildren(iconNode);
  }
};
themeButton?.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  setSetting('appearance', 'theme', next);
  refreshThemeButton();
});
addEventListener('settings-changed', refreshThemeButton);
refreshThemeButton();

addEventListener('unhandledrejection', (e) => { if (e.reason?.name !== 'AbortError') toast(e.reason?.message || 'Something went wrong.', 'error'); });
getSettings();
offline.register();
route();
