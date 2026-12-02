import * as Menu from '@radix-ui/react-dropdown-menu';
import { Check, Languages, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { enabledLanguages, languages } from '../../i18n/languages.js';
import { useTheme } from '../lib/theme.jsx';
import { Icon } from './Icon.jsx';

const trigger =
  'inline-flex min-h-touch min-w-touch items-center justify-center gap-1 rounded-ctl px-2 text-ink hover:bg-ink/10';
const content =
  'z-50 min-w-40 animate-pop-in rounded-ctl border border-line bg-surface p-1 shadow-pop';
const item =
  'flex min-h-touch cursor-pointer items-center justify-between gap-3 rounded-ctl px-3 text-body text-ink outline-none data-[highlighted]:bg-accent/10 data-[disabled]:cursor-not-allowed data-[disabled]:text-muted';

const THEMES = [
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
  { value: 'system', icon: Monitor },
];

/** Light, dark or system. The choice is stored in this browser. */
export function ThemeToggle() {
  const { t } = useTranslation();
  const { choice, resolved, setChoice } = useTheme();
  const current = THEMES.find((option) => option.value === resolved) ?? THEMES[0];
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={t('theme.label')} className={trigger}>
        <Icon icon={current.icon} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className={content}>
          <Menu.RadioGroup value={choice} onValueChange={setChoice}>
            {THEMES.map((option) => (
              <Menu.RadioItem key={option.value} value={option.value} className={item}>
                <span className="inline-flex items-center gap-2">
                  <Icon icon={option.icon} />
                  {t(`theme.${option.value}`)}
                </span>
                <Menu.ItemIndicator>
                  <Icon icon={Check} size={16} />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

/** Lists every configured language; ones not yet enabled are shown but cannot be chosen. */
export function LanguageSwitch() {
  const { t, i18n } = useTranslation();
  const active =
    enabledLanguages.find((language) => language.code === i18n.language) ?? enabledLanguages[0];
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={t('language.current', { name: active.name })} className={trigger}>
        <Icon icon={Languages} />
        <span className="text-body-sm font-medium" lang={active.code}>
          {active.name}
        </span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className={content}>
          <Menu.RadioGroup
            value={i18n.language}
            onValueChange={(code) => i18n.changeLanguage(code)}
          >
            {languages.map((language) => (
              <Menu.RadioItem
                key={language.code}
                value={language.code}
                disabled={!language.enabled}
                className={item}
              >
                <span lang={language.code}>
                  {language.name}
                  {language.enabled ? '' : ` (${t('language.soon')})`}
                </span>
                <Menu.ItemIndicator>
                  <Icon icon={Check} size={16} />
                </Menu.ItemIndicator>
              </Menu.RadioItem>
            ))}
          </Menu.RadioGroup>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
