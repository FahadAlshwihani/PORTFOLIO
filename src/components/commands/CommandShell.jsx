import ArabicDisplay from '../../i18n/ArabicDisplay';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CommandContext, CommandOpenContext } from './CommandContext';
import { isPaletteShortcut } from './commandRegistry';
import './commands.css';

const Palette = lazy(() => import('./CommandPalette'));

export function CommandTrigger({ labelled = false, menu = false }) {
  const { t } = useTranslation();
  const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';
  return <CommandContext.Consumer>{open => (
    <button type="button" className="command-trigger" aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K"
      aria-label={menu ? undefined : t('commands.title')} title={t('commands.title')} onClick={open}>
      <code dir="ltr" aria-hidden="true">&gt;_</code>
      {(menu || labelled) && <span><ArabicDisplay>{t(menu ? 'navigation.menu' : 'commands.title')}</ArabicDisplay></span>}
      {!labelled && <kbd className="command-shortcut" dir="ltr">{shortcut}</kbd>}
      {menu && <span className="visually-hidden"> — {t('commands.title')}</span>}
    </button>
  )}</CommandContext.Consumer>;
}

export default function CommandShell({ children }) {
  const [opened, setOpened] = useState(false);
  const trigger = useRef(null);
  const open = useCallback(() => {
    trigger.current = document.activeElement;
    setOpened(true);
  }, []);
  const close = useCallback(({ restore = true } = {}) => {
    setOpened(false);
    if (restore) requestAnimationFrame(() => trigger.current?.focus?.({ preventScroll: true }));
  }, []);
  useEffect(() => {
    const keydown = (event) => {
      if (opened && event.key === 'Escape' && !document.querySelector('.command-dialog[open]')) { close(); return; }
      if (!opened && isPaletteShortcut(event)) { event.preventDefault(); open(); }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [opened, open, close]);

  return <CommandContext.Provider value={open}>
    <CommandOpenContext.Provider value={opened}>{children}</CommandOpenContext.Provider>
    {opened && <Suspense fallback={null}><Palette onDismiss={close} /></Suspense>}
  </CommandContext.Provider>;
}
