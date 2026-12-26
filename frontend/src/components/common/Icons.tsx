// One icon family: 24px grid, 1.75 stroke, currentColor.
const base = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
} as const

export const SearchIcon = () => <svg {...base}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
export const PhotoIcon = () => <svg {...base}><rect x="3.5" y="5" width="17" height="14" rx="2" /><circle cx="9" cy="10.5" r="1.75" /><path d="M20.5 16l-4.5-4.5L7.5 19" /></svg>
export const CloseIcon = () => <svg {...base} width={14} height={14} strokeWidth={2.25}><path d="M5 5l14 14M19 5L5 19" /></svg>
export const ChevronIcon = () => <svg {...base} width={14} height={14} strokeWidth={2.25}><path d="M5 9l7 7 7-7" /></svg>
export const CheckIcon = () => <svg {...base} width={16} height={16} strokeWidth={2.25}><path d="M4.5 12.5l5 5L19.5 7" /></svg>
export const GridIcon = () => <svg {...base}><rect x="4" y="4" width="6.5" height="6.5" /><rect x="13.5" y="4" width="6.5" height="6.5" /><rect x="4" y="13.5" width="6.5" height="6.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" /></svg>
export const ListIcon = () => <svg {...base}><path d="M4 6h16M4 12h16M4 18h16" /></svg>
export const MoonIcon = () => <svg {...base}><path d="M20.5 14A8.5 8.5 0 1 1 10 3.5a6.75 6.75 0 0 0 10.5 10.5z" /></svg>
export const SunIcon = () => <svg {...base}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M2.5 12h2M19.5 12h2M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></svg>
export const BackIcon = () => <svg {...base}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
export const ExternalIcon = () => <svg {...base} width={16} height={16} strokeWidth={2}><path d="M8 16L19 5M10 5h9v9" /></svg>
