import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18next from 'i18next';
import en from '../../i18n/locales/en.json';
import ar from '../../i18n/locales/ar.json';
import CommandShell, { CommandTrigger } from './CommandShell';
import { matchCommands } from './commandRegistry';

function Location() { return <output>{useLocation().hash}</output>; }

test('ranks aliases, fuzzy and Arabic queries and omits unknown destinations', () => {
  const t = key => ar.commands.labels[key.split('.').at(-1)];
  expect(matchCommands('resume', t)[0].id).toBe('cv');
  expect(matchCommands('prjcts', t)[0].id).toBe('projects');
  expect(matchCommands('الشَّهَادَات', t)[0].id).toBe('certifications');
  expect(matchCommands('email', t)).toEqual([]);
  expect(matchCommands('tools', t)[0].section).toBe('skills');
  expect(matchCommands('hero', t)[0].section).toBe('home');
  expect(matchCommands('whatsapp', t)[0].external).toMatch(/^https:\/\/wa\.me\//);
});

test('ignores editable shortcuts, traps through native modal, filters, executes and restores focus', async () => {
  const i18n = i18next.createInstance();
  await i18n.init({ lng: 'en', resources: { en: { translation: en } } });
  const prototype = HTMLDialogElement.prototype;
  const original = { showModal: prototype.showModal, close: prototype.close };
  prototype.showModal = function () { this.setAttribute('open', ''); };
  prototype.close = function () { this.removeAttribute('open'); };
  const { unmount } = render(<I18nextProvider i18n={i18n}><MemoryRouter><CommandShell>
    <CommandTrigger /><input aria-label="Outside input" /><Location />
  </CommandShell></MemoryRouter></I18nextProvider>);
  try {
    fireEvent.keyDown(screen.getByLabelText('Outside input'), { key: 'k', ctrlKey: true });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Command palette' });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: 'k', ctrlKey: true });
    const input = await screen.findByRole('combobox');
    expect(input).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.change(input, { target: { value: 'zzz' } });
    expect(screen.getByText('No matching commands.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(document.body.style.overflow).toBe('');
    fireEvent.click(trigger);
    const search = await screen.findByRole('combobox');
    fireEvent.change(search, { target: { value: 'aws' } });
    fireEvent.keyDown(search, { key: 'Enter' });
    expect(screen.getByText('#certifications')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  } finally {
    unmount();
    Object.assign(prototype, original);
  }
});
