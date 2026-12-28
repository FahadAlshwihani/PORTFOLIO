import { professionalLinks, resume, portfolioOrigin, awsCredentialUrl } from '../../app/professionalProfile';

export const commands = [
  { id: 'home', aliases: ['hero', 'start'], section: 'home' },
  { id: 'whoami', aliases: ['about', 'profile'], section: 'about' },
  { id: 'projects', aliases: ['work', 'portfolio'], section: 'projects' },
  { id: 'experience', aliases: ['jobs', 'career', 'hire'], section: 'experience' },
  { id: 'skills', aliases: ['tools', 'stack'], section: 'skills' },
  { id: 'certifications', aliases: ['aws', 'credly', 'credentials'], section: 'certifications' },
  { id: 'cv', aliases: ['resume', 'pdf'], download: resume },
  { id: 'contact', aliases: ['connect', 'reach'], section: 'contact' },
  { id: 'startProject', name: 'start-project', aliases: ['freelance', 'collaboration', 'مشروع', 'تعاون', 'عمل حر'], section: 'contact' },
  { id: 'github', aliases: ['git', 'repositories'], external: professionalLinks.github },
  { id: 'linkedin', aliases: ['social', 'network'], external: professionalLinks.linkedin },
  { id: 'whatsapp', aliases: ['chat', 'message', 'واتساب'], section: 'contact-whatsapp' },
  { id: 'copyPortfolio', name: 'copy portfolio', aliases: ['نسخ الموقع'], copy: portfolioOrigin },
  { id: 'copyGithub', name: 'copy github', aliases: ['نسخ جيت هب'], copy: professionalLinks.github },
  { id: 'copyLinkedin', name: 'copy linkedin', aliases: ['نسخ لينكدإن'], copy: professionalLinks.linkedin },
  { id: 'copyCredential', name: 'copy credential', aliases: ['نسخ الشهادة'], copy: awsCredentialUrl },
  { id: 'langAr', name: 'lang ar', aliases: ['arabic', 'rtl'], language: 'ar' },
  { id: 'langEn', name: 'lang en', aliases: ['english', 'ltr'], language: 'en' },
  { id: 'help', aliases: ['?', 'commands'], showAll: true },
];

export const heroPaths = ['startProject', 'projects', 'experience'].map(id => commands.find(command => command.id === id));
export const sectionDestination = section => `/#${section}`;
export const sectionFocus = { commandFocus: true };

const normalize = (value) => value.toLowerCase().normalize('NFKD')
  .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
  .replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim();

export function matchCommands(query, t) {
  const needle = normalize(query);
  if (!needle) return commands;
  const score = (term) => {
    const text = normalize(term);
    if (text === needle) return 0;
    if (text.startsWith(needle)) return 1;
    if (text.includes(needle)) return 2;
    let offset = 0;
    for (const char of text) if (char === needle[offset]) offset += 1;
    return offset === needle.length ? 3 : Infinity;
  };
  return commands.map((command) => ({ command, rank: Math.min(...[
    command.name || command.id, ...command.aliases, t(`commands.labels.${command.id}`),
  ].map(score)) })).filter(({ rank }) => Number.isFinite(rank))
    .sort((a, b) => a.rank - b.rank).map(({ command }) => command);
}

export function isPaletteShortcut(event) {
  return !event.defaultPrevented && !event.repeat && !event.isComposing && !event.altKey && !event.shiftKey &&
    (event.ctrlKey || event.metaKey) && event.key?.toLowerCase() === 'k' &&
    !event.target?.closest?.('input,textarea,select,[role="textbox"],[contenteditable]:not([contenteditable="false"])');
}
