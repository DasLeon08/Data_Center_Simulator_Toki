// Line icons, drawn here so the game ships no image files and looks the same on every device.
const P: Record<string, string> = {
  money: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9.3c-.5-.9-1.5-1.4-2.8-1.4-1.7 0-2.8.8-2.8 2 0 2.9 5.8 1.4 5.8 4.2 0 1.2-1.2 2-2.900 2-1.400 0-2.500-.5-3.100-1.500M12 6v1.900M12 16.100V18"/>',
  time: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.200 2"/>',
  rep: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
  temp: '<path d="M10 4.500a2 2 0 0 1 4 0v9.200a4 4 0 1 1-4 0z"/><path d="M12 9.500v7"/>',
  power: '<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/>',
  net: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.800 3 2.800 15 0 18M12 3c-2.800 3-2.800 15 0 18"/>',
  over: '<path d="M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z"/>',
  jobs: '<rect x="5" y="4.500" width="14" height="16.500" rx="2"/><path d="M9 4.500v-1h6v1M8.500 10h7M8.500 13.500h7M8.500 17h4"/>',
  shop: '<path d="M3 4h2.500l2.200 10.500h9.800L20 7H7"/><circle cx="9" cy="18.500" r="1.500"/><circle cx="17" cy="18.500" r="1.500"/>',
  research: '<path d="M9.500 3h5M10 3v6L4.800 18.200A1.800 1.800 0 0 0 6.400 21h11.200a1.800 1.800 0 0 0 1.600-2.800L14 9V3M7.500 15h9"/>',
  build: '<path d="M4 21V8l8-4.500L20 8v13M9 21v-5h6v5M3 21h18M9 11h.01M15 11h.01"/>',
  chart: '<path d="M4 4v16h16M8 16v-4M12 16V8M16 16v-6"/>',
  career: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5.500H5a3 3 0 0 0 3 4M16 5.500h3a3 3 0 0 1-3 4M12 13v4M8.500 20h7M10 17h4"/>',
  team: '<circle cx="9" cy="8" r="3"/><path d="M3.500 19c.6-3 2.800-4.500 5.500-4.500s4.900 1.500 5.500 4.500"/><circle cx="17" cy="9" r="2.300"/><path d="M16 14.600c2.400 0 4 1.400 4.500 3.900"/>',
  warn: '<path d="M12 3.500L2.500 20h19zM12 10v4.500M12 17.300v.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.300v.2"/>',
  tablet: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M11 18h2"/>',
  ping: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M7 4.500v15l12-7.500z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  folder: '<path d="M3 7.500A1.500 1.500 0 0 1 4.500 6H9l2 2.500h8.500A1.500 1.500 0 0 1 21 10v8a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18z"/>',
  book: '<path d="M4 5.500A2.500 2.500 0 0 1 6.500 3H20v15H6.500A2.500 2.500 0 0 0 4 20.500zM4 20.500A2.500 2.500 0 0 0 6.500 21H20"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  server: '<path d="M4 4h16v6H4zM4 14h16v6H4zM7.500 7h.01M7.500 17h.01M11 7h5M11 17h5"/>',
  bench: '<path d="M14.500 5.500a4 4 0 0 0-5.300 5.300L3.500 16.500l4 4 5.700-5.700a4 4 0 0 0 5.300-5.300l-2.700 2.700-2.500-.5-.5-2.500z"/>',
  down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  up: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>',
  trash: '<path d="M4 7h16M9 7V4.500h6V7M6.500 7l1 13h9l1-13M10 11v5.500M14 11v5.500"/>',
  door: '<path d="M6 21V4.500L15 3v18M15 5h3v16M3 21h18M11.500 12.500v.01"/>',
  phone: '<rect x="7" y="2.500" width="10" height="19" rx="2"/><path d="M11 18.500h2"/>',
};

export type IconName = keyof typeof P;

/** An icon as an element. The drawings above are fixed texts of the game, never user input. */
export function icon(name: string, cls = ''): HTMLElement {
  const el = document.createElement('span');
  el.className = 'ico ' + cls;
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] ?? P.info}</svg>`;
  return el;
}
