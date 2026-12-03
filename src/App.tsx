import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { type ServiceName } from './config/agency';
import { PreloaderReveal } from './components/PreloaderReveal';
import { MagneticCursor } from './components/MagneticCursor';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { IntroSection } from './components/IntroSection';
import { ServicesSection } from './components/ServicesSection';
import { PortfolioSection } from './components/PortfolioSection';
import { AboutSection } from './components/AboutSection';
import { ProcessSection } from './components/ProcessSection';
import { ContactSection } from './components/ContactSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { AdminDashboard } from './components/AdminDashboard';

const RetroMouseScene = lazy(() => import('./components/RetroMouseScene'));

function parseAppRoute(pathname: string): 'home' | 'admin' | 'admin-login' {
  const normalized = (pathname.replace(/\/+$/, '') || '/').toLowerCase();
  if (normalized === '/admin/login') return 'admin-login';
  if (normalized === '/admin' || normalized.startsWith('/admin/')) return 'admin';
  return 'home';
}

export function App() {
  const [route, setRoute] = useState<'home' | 'admin' | 'admin-login'>(() => {
    if (typeof window !== 'undefined') {
      return parseAppRoute(window.location.pathname);
    }
    return 'home';
  });

  const [preloaderDone, setPreloaderDone] = useState(false);
  const [preselectedService, setPreselectedService] = useState<ServiceName | ''>('');
  const [referenceNote, setReferenceNote] = useState('');

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseAppRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateToRoute = useCallback((next: 'home' | 'admin' | 'admin-login') => {
    const targetPath =
      next === 'admin' ? '/admin' : next === 'admin-login' ? '/admin/login' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const syncAdminPath = useCallback((targetPath: '/admin' | '/admin/login') => {
    if (window.location.pathname !== targetPath) {
      window.history.replaceState({}, '', targetPath);
    }
    setRoute(targetPath === '/admin/login' ? 'admin-login' : 'admin');
  }, []);

  const scrollToSection = useCallback((sectionId: string) => {
    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectService = useCallback(
    (service: ServiceName) => {
      setPreselectedService(service);
      scrollToSection('contact');
    },
    [scrollToSection],
  );

  const handleStartSimilarProject = useCallback(
    (projectTitle: string) => {
      setReferenceNote(projectTitle);
      scrollToSection('contact');
    },
    [scrollToSection],
  );

  if (route === 'admin' || route === 'admin-login') {
    return (
      <>
        <MagneticCursor />
        <AdminDashboard
          currentRoute={route}
          onRedirectAdminPath={syncAdminPath}
          onBackToSite={() => navigateToRoute('home')}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F3E9] text-[#171923]">
      {!preloaderDone && (
        <PreloaderReveal onComplete={() => setPreloaderDone(true)} />
      )}
      <MagneticCursor />

      {/* Persistent Lazy-Loaded 3D Retro Mouse Experience (Background Layer z-[5]) */}
      <Suspense fallback={null}>
        <RetroMouseScene />
      </Suspense>

      <Navbar onNavigateSection={scrollToSection} />

      <main className="relative">
        <HeroSection
          onExploreWork={() => scrollToSection('work')}
          onStartProject={() => scrollToSection('contact')}
        />

        <IntroSection />

        <ServicesSection onSelectService={handleSelectService} />

        <PortfolioSection onStartSimilarProject={handleStartSimilarProject} />

        <AboutSection />

        <ProcessSection onStartProject={() => scrollToSection('contact')} />

        <ContactSection
          preselectedService={preselectedService}
          referenceNote={referenceNote}
        />
      </main>

      <Footer
        onNavigateSection={scrollToSection}
        onSelectService={handleSelectService}
      />

      <FloatingWhatsApp />
    </div>
  );
}

export default App;
