import { useTranslation } from 'react-i18next';
import LanguageSwitcher from './LanguageSwitcher';
import { CommandTrigger } from '../../components/commands/CommandShell';
import AvatarHome from '../../components/avatar/AvatarHome';
import './Header.css';

export default function Header() {
  const { t } = useTranslation();
  return <header className="site-header" aria-label={t('navigation.headerLabel')}>
    <LanguageSwitcher />
    <AvatarHome />
    <CommandTrigger menu />
  </header>;
}
