import { useCallback, useEffect, useState } from 'react';
import { SignaturePreloader } from './components/SignaturePreloader';
import { PortfolioDemo } from './components/PortfolioDemo';
import type { PreloaderTheme } from './components/SignatureSvg';
import type { SignatureStyleId } from './data/signaturePaths';

/**
 * Optional: Set your live portfolio URL here if you want this page to act as a
 * standalone splash/redirect link (e.g. 'https://your-portfolio.com').
 * Leave as `undefined` to reveal the portfolio content directly inside this React app.
 */
const PORTFOLIO_REDIRECT_URL: string | undefined = undefined;

export default function App() {
  const [isPreloaderOpen, setIsPreloaderOpen] = useState(true);
  const [isPortfolioRevealed, setIsPortfolioRevealed] = useState(false);
  const [theme, setTheme] = useState<PreloaderTheme>('obsidian');
  const [signatureStyle, setSignatureStyle] =
    useState<SignatureStyleId>('executive');

  useEffect(() => {
    document.body.classList.toggle('theme-alabaster', theme === 'alabaster');
  }, [theme]);

  const handleExitStart = useCallback(() => {
    setIsPortfolioRevealed(true);
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    setIsPreloaderOpen(false);
    setIsPortfolioRevealed(true);
  }, []);

  const handleReplaySignature = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setIsPortfolioRevealed(false);
    setIsPreloaderOpen(true);
  }, []);

  const handleSelectSignatureStyle = useCallback((style: SignatureStyleId) => {
    setSignatureStyle(style);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setIsPortfolioRevealed(false);
    setIsPreloaderOpen(true);
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'obsidian' ? 'alabaster' : 'obsidian'));
  }, []);

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      <SignaturePreloader
        isOpen={isPreloaderOpen}
        onExitStart={handleExitStart}
        onComplete={handlePreloaderComplete}
        redirectUrl={PORTFOLIO_REDIRECT_URL}
        signatureStyle={signatureStyle}
        theme={theme}
        subtitle="PORTFOLIO"
        allowSkip
      />

      <PortfolioDemo
        isRevealed={isPortfolioRevealed}
        theme={theme}
        signatureStyle={signatureStyle}
        onToggleTheme={handleToggleTheme}
        onReplaySignature={handleReplaySignature}
        onSelectSignatureStyle={handleSelectSignatureStyle}
      />
    </>
  );
}
