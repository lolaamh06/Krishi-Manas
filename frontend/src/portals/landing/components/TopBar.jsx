import * as Menu from '@radix-ui/react-dropdown-menu';
import clsx from 'clsx';
import { MenuIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Brand from '../../../app/layouts/Brand.jsx';
import { buttonClasses } from '../../../shared/ui/Button.jsx';
import { Icon } from '../../../shared/ui/Icon.jsx';
import { LanguageSwitch, ThemeToggle } from '../../../shared/ui/menus.jsx';

const LINKS = [
  { id: 'problem', key: 'landing.nav.problem' },
  { id: 'how', key: 'landing.nav.how' },
  { id: 'score', key: 'landing.nav.score' },
  { id: 'portals', key: 'landing.nav.portals' },
  { id: 'pilot', key: 'landing.nav.pilot' },
];

/** Sticky top bar. Gets a blurred background once the page is scrolled. */
export function TopBar() {
  const { t } = useTranslation();
  const sentinel = useRef(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const element = sentinel.current;
    if (!element || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div ref={sentinel} aria-hidden="true" className="absolute left-0 top-0 h-2 w-px" />
      <header
        className={clsx(
          'fixed inset-x-0 top-0 z-40 border-b transition duration-base ease-out',
          scrolled ? 'border-line bg-bg/80 backdrop-blur-md' : 'border-transparent bg-transparent',
        )}
      >
        <div className="mx-auto flex h-16 max-w-landing items-center justify-between gap-2 px-4 md:px-8">
          <Brand />
          <nav aria-label={t('landing.nav.label')} className="hidden items-center gap-1 lg:flex">
            {LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="inline-flex min-h-touch items-center rounded-ctl px-3 text-body-sm font-medium text-ink hover:bg-ink/10"
              >
                {t(link.key)}
              </a>
            ))}
          </nav>
          <div className="flex items-center">
            <LanguageSwitch />
            <ThemeToggle />
            <a
              href="#how"
              className={buttonClasses({
                size: 'md',
                className: 'ms-2 hidden sm:inline-flex lg:ms-3',
              })}
            >
              {t('landing.nav.seeHow')}
            </a>
            <Menu.Root>
              <Menu.Trigger
                aria-label={t('landing.nav.menu')}
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-ctl text-ink hover:bg-ink/10 lg:hidden"
              >
                <Icon icon={MenuIcon} />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Content
                  align="end"
                  sideOffset={4}
                  className="z-50 min-w-48 animate-pop-in rounded-ctl border border-line bg-surface p-1 shadow-pop"
                >
                  {LINKS.map((link) => (
                    <Menu.Item key={link.id} asChild>
                      <a
                        href={`#${link.id}`}
                        className="flex min-h-touch cursor-pointer items-center rounded-ctl px-3 text-body text-ink outline-none data-[highlighted]:bg-accent/10"
                      >
                        {t(link.key)}
                      </a>
                    </Menu.Item>
                  ))}
                </Menu.Content>
              </Menu.Portal>
            </Menu.Root>
          </div>
        </div>
      </header>
    </>
  );
}
