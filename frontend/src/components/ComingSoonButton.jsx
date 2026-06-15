/**
 * Disabled-кнопка, обозначающая функциональность, которая появится позже.
 */
export default function ComingSoonButton({ label, hint = 'Скоро появится' }) {
  return (
    <button
      type="button"
      className="btn btn--coming-soon"
      disabled
      title={hint}
      aria-label={`${label} — ${hint}`}
    >
      {label}
      <span className="btn__badge">скоро</span>
    </button>
  );
}
