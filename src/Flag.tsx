/** The flag that boats fly over a diver. */
export function Flag({ label }: { label: string }) {
  return (
    <svg className="flag" viewBox="0 0 18 14" role="img" aria-label={label}>
      <rect width="18" height="14" rx="1.5" fill="currentColor" />
      <path className="stripe" d="M0 0h4.5L18 10.5V14h-4.5L0 3.5z" />
    </svg>
  );
}
