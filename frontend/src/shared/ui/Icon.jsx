/** The only way icons are drawn: lucide, 1.75 stroke, 20 px by default, hidden from assistive technology. */
export function Icon({ icon: Glyph, size = 20, className, ...props }) {
  return (
    <Glyph
      size={size}
      strokeWidth={1.75}
      aria-hidden="true"
      focusable="false"
      className={className}
      {...props}
    />
  );
}
