// Small line icons drawn for this app (24px grid, stroke = currentColor).
const P: Record<string, string> = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  diary: 'M6 3h11a1 1 0 011 1v16a1 1 0 01-1 1H6zM6 3v18M9.5 8h5M9.5 12h5',
  pay: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6 10v4M18 10v4',
  remit: 'M4 12h13M13 7l5 5-5 5M4 5v14',
  settings: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z',
  flag: 'M5 21V4M5 4h12l-2 4 2 4H5',
  bed: 'M3 18V7M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5M7 11.5a1.5 1.5 0 100-.01',
  cross: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z',
  share: 'M12 3v12M7 8l5-5 5 5M5 13v7h14v-7',
  copy: 'M8 8h11v13H8zM5 16V3h11',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  upload: 'M12 15V3M7 8l5-5 5 5M5 21h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',
  text: 'M4 7V5h16v2M12 5v14M8 19h8',
  globe: 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18',
  family: 'M7 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM17 8a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM3 20v-5a4 4 0 018 0v5M13 20v-5a4 4 0 018 0v5',
  person: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21v-2a6 6 0 0112 0v2',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
};

export function Icon({ name, size = 24 }: { name: keyof typeof P | string; size?: number }) {
  return (
    <svg class="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={P[name] ?? ''} />
    </svg>
  );
}
