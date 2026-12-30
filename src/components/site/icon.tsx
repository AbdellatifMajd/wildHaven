/** Brand mark (moved from build.py). */
export function LogoMark() {
  return (
    <svg className="logo-mark" viewBox="0 0 48 48" aria-hidden="true">
      <path
        d="M7 45V22C7 12 15 9 19 7C22 5.5 23 4 24 2C25 4 26 5.5 29 7C33 9 41 12 41 22V45"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      />
      <path d="M10 40L20 23L25 30L29 25L38 40Z" fill="currentColor" />
      <path d="M16.5 29L20 23L23.5 28L21 27L19.5 29L18 28Z" fill="#FAFAF8" />
      <circle cx="30" cy="17" r="3.2" fill="#B89A52" />
    </svg>
  );
}

const ICONS = {
  arrow: "M4 12h15M13 6l6 6-6 6",
  back: "M20 12H5M11 6l-6 6 6 6",
  clock: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  pin: "M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  guide: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 21c.6-4 3.6-6.5 7.5-6.5s6.9 2.5 7.5 6.5",
  car: "M4 16v-4l2-5.5h12l2 5.5v4M3 16h18v2.5H3ZM7 12.5h10",
  bed: "M3 19V6M3 15.5h18V19M21 15.5V12a3 3 0 0 0-3-3h-7v6.5M7 12.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  meal: "M6 3v7a2.5 2.5 0 0 0 5 0V3M8.5 12.5V21M17 3c-2 1.5-3 4-3 7v3h3V3ZM17 13v8",
  message: "M4 5h16v11H9l-5 4ZM8 9h8M8 12h5",
  menu: "M3 7h18M3 12h18M3 17h18",
  whatsapp: "M12 3.5a8.5 8.5 0 0 0-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1 0 12 3.5ZM8.7 8.3c-.6 1.7 2.9 6 5.7 6.3.9.1 1.7-.5 1.8-1.4l-2-1-1 .9c-.9-.4-1.9-1.3-2.3-2.3l.8-1-.8-1.9c-1-.1-1.9 0-2.2.4Z",
} as const;

export function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}
