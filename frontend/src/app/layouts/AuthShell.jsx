import { LanguageSwitch, ThemeToggle } from '../../shared/ui/menus.jsx';
import Brand from './Brand.jsx';
import SkipLink from './SkipLink.jsx';

/** Centered page for sign in, register and waiting screens. `width` is a Tailwind max-width class. */
export default function AuthShell({ title, subtitle, children, footer, width = 'max-w-farmer' }) {
  return (
    <div className="min-h-screen bg-canvas">
      <SkipLink />
      <header className="mx-auto flex max-w-mitra items-center justify-between px-4 py-2">
        <Brand />
        <div className="flex items-center">
          <LanguageSwitch />
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className={`mx-auto flex flex-col gap-4 px-4 pb-12 pt-4 ${width}`}
      >
        <div>
          <h1 className="font-display text-h1 text-ink">{title}</h1>
          {subtitle ? <p className="text-body text-muted">{subtitle}</p> : null}
        </div>
        {children}
        {footer}
      </main>
    </div>
  );
}
