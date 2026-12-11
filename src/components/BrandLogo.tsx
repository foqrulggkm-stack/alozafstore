interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'w-8 h-8' }: BrandLogoProps) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="var(--accent-primary)" />
      <path
        d="M18 7.5L27.5 25.5H22.2L18 17.2L13.8 25.5H8.5L18 7.5Z"
        fill="white"
      />
      <path
        d="M14.8 25.5L18 19.6L21.2 25.5H14.8Z"
        fill="white"
        fillOpacity="0.45"
      />
    </svg>
  );
}
