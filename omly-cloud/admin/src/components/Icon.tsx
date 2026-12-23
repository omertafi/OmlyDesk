/* Inline stroke icons — 1.6px line, rounded, inherit currentColor.
   Kept minimal and consistent so nothing reads as clip-art. */
type IconProps = { name: IconName; size?: number; className?: string };

export type IconName =
  | 'dashboard' | 'license' | 'devices' | 'blocked' | 'users' | 'plans'
  | 'search' | 'plus' | 'logout' | 'check' | 'x' | 'ban' | 'unlock'
  | 'online' | 'copy' | 'chevron' | 'edit' | 'arrow-up' | 'arrow-down'
  | 'windows' | 'macos' | 'linux' | 'android' | 'ios' | 'spinner' | 'shield';

const paths: Record<IconName, JSX.Element> = {
  dashboard: <><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>,
  license: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3 10h18" /><path d="M7 15h4" /></>,
  devices: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></>,
  blocked: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6" /><path d="M17.5 13.4A5.5 5.5 0 0 1 20.5 19" /></>,
  plans: <><path d="M4 7l8-4 8 4-8 4-8-4Z" /><path d="M4 12l8 4 8-4" /><path d="M4 17l8 4 8-4" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  logout: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 12H3M6 8l-3 4 3 4" /></>,
  check: <><path d="M5 12l4.5 4.5L19 7" /></>,
  x: <><path d="M6 6l12 12M18 6L6 18" /></>,
  ban: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  unlock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 7.5-2" /></>,
  online: <circle cx="12" cy="12" r="5" />,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h8" /></>,
  chevron: <><path d="M9 6l6 6-6 6" /></>,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16v4Z" /><path d="M13.5 6.5l4 4" /></>,
  'arrow-up': <><path d="M12 19V5M6 11l6-6 6 6" /></>,
  'arrow-down': <><path d="M12 5v14M6 13l6 6 6-6" /></>,
  windows: <><rect x="3" y="4" width="8" height="7" rx="0.5" /><rect x="13" y="4" width="8" height="7" rx="0.5" /><rect x="3" y="13" width="8" height="7" rx="0.5" /><rect x="13" y="13" width="8" height="7" rx="0.5" /></>,
  macos: <><path d="M12 7c0-2 1.5-3.5 3.5-3.5" /><path d="M16 11c2 0 3.5 2 3.5 4.5 0 2.5-2 4.5-3.5 4.5-1 0-1.5-.6-3-.6s-2 .6-3 .6C6.5 20 4.5 17.5 4.5 14.5 4.5 12 6.5 10.5 8.5 10.5c1.3 0 2 .7 3.5.7s2.2-.7 4-.2" /></>,
  linux: <><path d="M9 4.5c0-1 .8-1.5 3-1.5s3 .5 3 1.5c0 2 1.5 3.5 1.5 6s2 4 2 6.5c0 1.5-1 2.5-2.5 2.5-1 0-1.5-1-3.5-1s-2.5 1-3.5 1C7 20 6 19 6 17.5 6 15 8 13.5 8 11s1-1.5 1-6.5Z" /></>,
  android: <><rect x="6" y="9" width="12" height="9" rx="2" /><path d="M8 9l-1.5-3M16 9l1.5-3M9 18v2M15 18v2" /></>,
  ios: <><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></>,
  spinner: <><path d="M12 3a9 9 0 1 0 9 9" /></>,
  shield: <><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3Z" /></>,
};

export function Icon({ name, size = 18, className }: IconProps) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
