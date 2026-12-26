export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0 drop-shadow-sm"
    >
      <defs>
        <linearGradient id="sp-crimson" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8333B" />
          <stop offset="100%" stopColor="#6E161C" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#sp-crimson)" />
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="rgba(255,235,210,0.35)" strokeWidth="1.5" />
      <path
        d="M12.5 16.5C12.5 13.7 14.9 11.5 18 11.5H25C25.8 11.5 26.5 12.2 26.5 13C26.5 13.8 25.8 14.5 25 14.5H18C16.6 14.5 15.5 15.4 15.5 16.5C15.5 17.6 16.6 18.5 18 18.5H22C25.1 18.5 27.5 20.7 27.5 23.5C27.5 26.3 25.1 28.5 22 28.5H14C13.2 28.5 12.5 27.8 12.5 27C12.5 26.2 13.2 25.5 14 25.5H22C23.4 25.5 24.5 24.6 24.5 23.5C24.5 22.4 23.4 21.5 22 21.5H18C14.9 21.5 12.5 19.3 12.5 16.5Z"
        fill="#FFF5E6"
      />
      <circle cx="29.5" cy="11.5" r="2" fill="#F5D399" />
    </svg>
  );
}
