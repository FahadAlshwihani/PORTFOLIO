import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { matchCommands, sectionDestination, sectionFocus } from './commandRegistry';
import { tryCopyPublicLink } from '../../app/publicClipboard';

export default function CommandPalette({ onDismiss }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const ref = useRef(null);
  const input = useRef(null);
  const [query, setQuery] = useState('');
  const [position, setPosition] = useState(0);
  const [copyResult, setCopyResult] = useState(null);
  const results = matchCommands(query, t);
  const active = results.length ? Math.min(position, results.length - 1) : -1;

  useLayoutEffect(() => {
    const dialog = ref.current;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    input.current.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const list = ref.current.querySelector('[role="listbox"]');
    const item = list.querySelector('[aria-selected="true"]');
    if (item) {
      const row = item.getBoundingClientRect();
      const bounds = list.getBoundingClientRect();
      if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
      else if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
    }
  }, [active, query]);

  const select = async (command) => {
    if (!command) return;
    if (command.copy) {
      const copied = await tryCopyPublicLink(command.copy);
      setCopyResult({ copied, url: command.copy });
      return;
    }
    if (command.showAll) { setQuery(''); setPosition(0); input.current.focus(); return; }
    onDismiss({ restore: !command.section });
    if (command.section) navigate(sectionDestination(command.section), { state: sectionFocus });
    if (command.language) void i18n.changeLanguage(command.language);
    if (command.external || command.download) {
      const link = document.createElement('a');
      link.href = command.external || command.download.href;
      if (command.download) link.download = command.download.filename;
      else { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      document.body.append(link);
      link.click();
      link.remove();
    }
  };

  return <dialog ref={ref} className="command-dialog" aria-labelledby="command-title"
    onCancel={event => { event.preventDefault(); onDismiss(); }}
    onClick={event => { if (event.target === event.currentTarget) onDismiss(); }}>
    <div className="command-panel">
      <header><h2 id="command-title">{t('commands.title')}</h2>
        <button className="command-close" type="button" onClick={() => onDismiss()} aria-label={t('navigation.close')}>
          <kbd aria-hidden="true">Esc</kbd>
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="m4 4 10 10M14 4 4 14" stroke="currentColor" strokeWidth="1.5" /></svg>
        </button>
      </header>
      <div className="command-input"><span aria-hidden="true" dir="ltr">$</span>
        <input ref={input} role="combobox" type="search" autoComplete="off" spellCheck={false} dir="auto"
          aria-label={t('commands.search')} placeholder={t('commands.search')} value={query}
          aria-expanded="true" aria-autocomplete="list" aria-controls="command-results"
          aria-activedescendant={active >= 0 ? `command-${results[active].id}` : undefined}
          onChange={event => { setQuery(event.target.value); setPosition(0); setCopyResult(null); }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
              event.preventDefault();
              setPosition((active + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
            } else if (event.key === 'Enter') { event.preventDefault(); select(results[active]); }
          }} />
      </div>
      <ul id="command-results" role="listbox" aria-label={t('commands.title')}>
        {results.map((command, index) => <li key={command.id} id={`command-${command.id}`} role="option"
          aria-selected={index === active} onMouseDown={event => event.preventDefault()} onClick={() => select(command)}>
          <code dir="ltr">{command.name || command.id}</code><span>{t(`commands.labels.${command.id}`)}</span>
        </li>)}
      </ul>
      {!results.length && <p role="status">{t('commands.empty')}</p>}
      <div role="status">{copyResult && t(copyResult.copied ? 'clipboard.success' : 'clipboard.failure')}</div>
      {copyResult && !copyResult.copied && <input className="command-copy-fallback" dir="ltr" readOnly
        aria-label={t('clipboard.manual')} value={copyResult.url} onFocus={event => event.target.select()} />}
      <footer><kbd dir="ltr">↑ ↓</kbd> {t('commands.move')} <kbd dir="ltr">↵</kbd> {t('commands.run')}</footer>
    </div>
  </dialog>;
}
