import Lanyard from '../../components/ui/Lanyard/Lanyard';
import Terminal from './Terminal';
import { useTranslation } from 'react-i18next';
import { openToOpportunities } from '../../app/professionalProfile';
import './HeroSection.css';

// Silk itself now renders in HeroSilkTransition (see Homepage.jsx) — a
// sibling positioned behind both Hero and About, so its canvas can bleed
// past this section's own overflow:hidden (which stays in place for the
// Lanyard) into the top of About. Hero's own box/height is unchanged.
//
// The hero canvases are imported eagerly (NOT code-split): they are the
// above-the-fold primary visual, so they must be available on first
// paint with no Suspense fallback. Only below-the-fold WebGL
// (FaultyTerminal) and interaction-only components (ProjectModal) stay
// lazy.
export default function HeroSection() {
  const { t } = useTranslation();
  return (
    <div className="hero-section">
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <filter id="glass-distort" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.65 0.65"
              numOctaves="3"
              seed="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="6"
              xChannelSelector="R"
              yChannelSelector="G"
              result="distorted"
            />
            <feGaussianBlur in="distorted" stdDeviation="0.4" result="blurred" />
            <feComposite in="blurred" in2="SourceGraphic" operator="atop" />
          </filter>
        </defs>
      </svg>
      <div className="hero-overlay">
        <div className="hero-text-shield" />
        <div className="hero-glass-text">
          <Terminal />
          <div className="hero-professional">
            <p>{t('hero.statement')}</p>
            {openToOpportunities && <p className="hero-availability"><span aria-hidden="true">▪</span> {t('hero.availability')}</p>}
          </div>
        </div>
        <div className="hero-lanyard">
          <Lanyard
            frontImage="/ME.jpeg"
            frontImagePosition={[0.44, 0.22]}
            frontImageScale={1.06}
            imageFit="cover"
            orientation="portrait"
            finish="matte"
            cornerRadius={0.3}
            cardColor="#ffffff"
            strapColor="#1a1a1a"
            strapLength={0.58}
            strapWidth={0.46}
            metal="graphite"
            gravity={1}
            damping={0.65}
            elasticity={0.45}
            breeze={0.06}
          />
        </div>
      </div>
    </div>
  );
}
