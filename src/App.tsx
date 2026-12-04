import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { useEffect, useRef, useState } from 'react';
import { ProgramModal } from './components/ProgramModal';
import { ResilientImage } from './components/ResilientImage';
import { TeacherPortal, type LiveCalendarEvent } from './components/TeacherPortal';
import {
  CAMPUS_EVENTS,
  GRADE_BANDS,
  HERO_IMAGE,
  KEY_RATIOS,
  PRINCIPAL_PROFILE,
  SCHOOL_CONTACT,
  STUDIO_PROGRAMS,
  type GradeBand,
  type StudioProgram,
} from './data/schoolData';
import { db, handleFirestoreError, OperationType } from './firebase';

const CATEGORY_COLOR_MAP: Record<StudioProgram['categoryTone'], string> = {
  secondary: 'text-light-secondary',
  primary: 'text-light-primary',
  tertiary: 'text-light-tertiary',
};

function isPortalRoute(): boolean {
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('portal') === 'teacher' ||
    window.location.hash === '#/teacher-portal'
  );
}

export default function App() {
  const [activeGradeBand, setActiveGradeBand] = useState<GradeBand['id']>('k2');
  const [selectedProgram, setSelectedProgram] = useState<StudioProgram | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isTeacherPortal, setIsTeacherPortal] = useState<boolean>(isPortalRoute);
  const [liveEvents, setLiveEvents] = useState<LiveCalendarEvent[]>([]);
  const [eventsLoaded, setEventsLoaded] = useState(false);

  const tabRefs = useRef<Record<GradeBand['id'], HTMLButtonElement | null>>({
    k2: null,
    '35': null,
  });

  useEffect(() => {
    const onRouteChange = () => {
      setIsTeacherPortal(isPortalRoute());
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  useEffect(() => {
    const eventsPath = 'calendarEvents';
    const q = query(collection(db, eventsPath), orderBy('eventDateIso', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: LiveCalendarEvent[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<LiveCalendarEvent, 'id'>;
          return {
            id: docSnap.id,
            title: data.title,
            eventDateIso: data.eventDateIso,
            dateLabel: data.dateLabel,
            timeAndLocation: data.timeAndLocation,
            description: data.description || '',
            audience: data.audience || '',
            createdByUid: data.createdByUid,
            createdByName: data.createdByName,
          };
        });
        setLiveEvents(rows);
        setEventsLoaded(true);
      },
      (error) => {
        setEventsLoaded(true);
        handleFirestoreError(error, OperationType.LIST, eventsPath);
      },
    );

    return () => unsubscribe();
  }, []);

  const openTeacherPortal = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('portal', 'teacher');
    url.hash = '';
    window.history.pushState(null, '', url.pathname + url.search);
    setIsTeacherPortal(true);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToHome = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('portal');
    url.hash = '';
    window.history.pushState(null, '', url.pathname + url.search);
    setIsTeacherPortal(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, currentId: GradeBand['id']) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const nextId: GradeBand['id'] =
        e.key === 'Home' ? 'k2' : e.key === 'End' ? '35' : currentId === 'k2' ? '35' : 'k2';
      setActiveGradeBand(nextId);
      tabRefs.current[nextId]?.focus();
    }
  };

  if (isTeacherPortal) {
    return (
      <TeacherPortal
        liveEvents={liveEvents}
        eventsLoaded={eventsLoaded}
        onBackToSite={navigateToHome}
      />
    );
  }

  const currentBand = GRADE_BANDS.find((band) => band.id === activeGradeBand) ?? GRADE_BANDS[0];
  const displayedEvents = liveEvents.length > 0 ? liveEvents : CAMPUS_EVENTS;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Sample Site Top Notice */}
      <div className="w-full bg-light-secondary-container text-light-on-secondary-container border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-page-margin py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              info
            </span>
            <span className="font-label text-label-sm uppercase">
              Sample Website • Maplebrook Sample School (Grades K–5)
            </span>
          </div>
          <span className="font-label text-label-sm">Demonstration Layout &amp; Copy</span>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 w-full bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-page-margin py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="flex items-center gap-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm shrink-0"
          >
            <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                school
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="font-headline text-title-lg text-light-on-surface whitespace-nowrap">
                Maplebrook
              </span>
              <span
                role="status"
                className="inline-flex items-center px-2 py-0.5 rounded-sm bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm uppercase whitespace-nowrap"
              >
                Sample
              </span>
            </div>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            <a
              href="#academics"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              Academics
            </a>
            <a
              href="#student-life"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              Student Life
            </a>
            <a
              href="#calendar"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              Calendar
            </a>
            <a
              href="#about"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="#contact"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0"
            >
              Schedule a Visit
            </a>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden w-10 h-10 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                {mobileMenuOpen ? 'close' : 'menu'}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-light-outline-variant bg-light-surface-container-low px-page-margin py-3 flex flex-col gap-1"
          >
            <a
              href="#academics"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 font-label text-label-lg text-light-on-surface hover:text-light-primary"
            >
              Academics
            </a>
            <a
              href="#student-life"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 font-label text-label-lg text-light-on-surface hover:text-light-primary"
            >
              Student Life
            </a>
            <a
              href="#calendar"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 font-label text-label-lg text-light-on-surface hover:text-light-primary"
            >
              Calendar
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 font-label text-label-lg text-light-on-surface hover:text-light-primary"
            >
              About
            </a>
          </nav>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Split-Screen Hero Showcase */}
        <section className="max-w-6xl mx-auto px-page-margin py-section">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Column: Headline, Copy, Actions, Interactive Grade-Level Tabs */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <span
                  role="status"
                  aria-label="Sample elementary school"
                  className="inline-block w-2.5 h-2.5 rounded-full bg-accent shrink-0"
                />
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                  Sample Elementary • Grades K–5
                </span>
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
                Curiosity grows in every studio and garden.
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
                Maplebrook Sample School is an arts- and inquiry-led elementary academy where
                small-group math labs, daily ceramics, and outdoor ecology shape joyful learning.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="#academics"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0"
                >
                  Explore K–5 Programs
                </a>

                <a
                  href="#calendar"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap shrink-0"
                >
                  <span
                    className="material-symbols-outlined text-title-md text-light-primary"
                    aria-hidden="true"
                  >
                    calendar_month
                  </span>
                  <span>View School Calendar</span>
                </a>
              </div>

              {/* Interactive Grade-Level Tabs */}
              <div className="flex flex-col gap-3 pt-2">
                <div
                  role="tablist"
                  aria-label="Grade bands"
                  className="inline-flex items-center gap-1 p-1 rounded-md bg-light-surface-container border border-light-outline-variant w-fit"
                >
                  {GRADE_BANDS.map((band) => {
                    const isSelected = band.id === activeGradeBand;
                    return (
                      <button
                        key={band.id}
                        ref={(el) => {
                          tabRefs.current[band.id] = el;
                        }}
                        role="tab"
                        id={`tab-${band.id}`}
                        aria-selected={isSelected}
                        aria-controls={`panel-${band.id}`}
                        tabIndex={isSelected ? 0 : -1}
                        type="button"
                        onClick={() => setActiveGradeBand(band.id)}
                        onKeyDown={(e) => handleTabKeyDown(e, band.id)}
                        className={`px-4 py-2 rounded-sm font-label text-label-lg transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${
                          isSelected
                            ? 'bg-light-primary text-light-on-primary'
                            : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                        }`}
                      >
                        {band.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  role="tabpanel"
                  id={`panel-${currentBand.id}`}
                  aria-labelledby={`tab-${currentBand.id}`}
                  tabIndex={0}
                  className="p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-title text-title-md text-light-on-surface">
                      {currentBand.title}
                    </span>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {currentBand.description}
                    </p>
                    <p className="font-label text-label-sm text-light-primary pt-1">
                      {currentBand.studioHours}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Framed Campus Photo & Key Ratios */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="rounded-md overflow-hidden border border-light-outline-variant bg-light-surface-container">
                <ResilientImage
                  src={HERO_IMAGE.url}
                  alt={HERO_IMAGE.alt}
                  fallbackIcon="palette"
                  fallbackLabel="Sunlit Maplebrook Classroom"
                  className="w-full h-96 object-cover"
                />
              </div>

              <div className="grid grid-cols-3 gap-4 p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
                {KEY_RATIOS.map((ratio, idx) => (
                  <div
                    key={ratio.label}
                    className={`flex flex-col gap-0.5 ${
                      idx > 0 ? 'border-l border-light-outline-variant pl-4' : ''
                    }`}
                  >
                    <span className="font-headline text-headline-md text-light-primary tabular-nums">
                      {ratio.value}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {ratio.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Academics & Studios Showcase */}
        <section
          id="academics"
          className="w-full bg-light-surface-container-low border-y border-light-outline-variant py-section"
        >
          <div className="max-w-6xl mx-auto px-page-margin flex flex-col gap-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="flex flex-col gap-2 max-w-2xl">
                <span className="font-label text-label-sm uppercase text-light-secondary">
                  Academics &amp; Studios
                </span>
                <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance">
                  Hands-on learning across every grade
                </h2>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-md text-pretty">
                Every week blends core literacy and inquiry math with dedicated studio time in
                ceramics, ensemble music, and outdoor science.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
              {STUDIO_PROGRAMS.map((program) => (
                <article
                  key={program.id}
                  className="h-full flex flex-col justify-between gap-4 p-5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant transition-colors duration-state-change ease-state-change hover:border-light-primary"
                >
                  <div className="flex flex-col gap-4">
                    <ResilientImage
                      src={program.imageUrl}
                      alt={program.imageAlt}
                      fallbackIcon={program.fallbackIcon}
                      fallbackLabel={program.title}
                      className="w-full h-48 object-cover rounded-sm border border-light-outline-variant"
                    />
                    <header className="flex flex-col gap-1">
                      <span
                        className={`font-label text-label-sm uppercase ${
                          CATEGORY_COLOR_MAP[program.categoryTone]
                        }`}
                      >
                        {program.category}
                      </span>
                      <h3 className="font-headline text-title-lg text-light-on-surface">
                        {program.title}
                      </h3>
                    </header>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {program.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedProgram(program)}
                    className="w-fit inline-flex items-center gap-1.5 font-label text-label-lg text-light-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm pt-1"
                  >
                    <span>Explore studio curriculum</span>
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Student Life: Principal's Note & Upcoming Events */}
        <section id="student-life" className="max-w-6xl mx-auto px-page-margin py-section">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Principal's Note (7 cols) */}
            <div
              id="about"
              className="lg:col-span-7 flex flex-col justify-between gap-6 p-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant"
            >
              <div className="flex flex-col gap-4">
                <span className="font-label text-label-sm uppercase text-light-primary">
                  From Our Principal
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface text-balance">
                  {PRINCIPAL_PROFILE.quote}
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                  {PRINCIPAL_PROFILE.bio}
                </p>
              </div>

              <div className="flex items-center gap-4 pt-4 border-t border-light-outline-variant">
                <ResilientImage
                  src={PRINCIPAL_PROFILE.imageUrl}
                  alt={PRINCIPAL_PROFILE.imageAlt}
                  fallbackIcon="person"
                  fallbackLabel={PRINCIPAL_PROFILE.name}
                  className="w-14 h-14 rounded-full object-cover border border-light-outline-variant shrink-0"
                />
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-light-on-surface">
                    {PRINCIPAL_PROFILE.name}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface-variant">
                    {PRINCIPAL_PROFILE.role}
                  </span>
                </div>
              </div>
            </div>

            {/* Upcoming Events (5 cols) */}
            <article
              id="calendar"
              className="lg:col-span-5 flex flex-col justify-between gap-6 p-8 rounded-md bg-light-surface-container-low border border-light-outline-variant"
            >
              <div className="flex flex-col gap-5">
                <header className="flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-sm uppercase text-light-secondary">
                      Campus Calendar
                    </span>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      Upcoming Events
                    </h2>
                  </div>
                  <span
                    role="status"
                    aria-label={`${displayedEvents.length} upcoming events`}
                    className="inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums"
                  >
                    {displayedEvents.length}
                  </span>
                </header>

                <div className="flex flex-col divide-y divide-light-outline-variant">
                  {displayedEvents.map((ev) => (
                    <div key={ev.id} className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-4">
                      <span className="font-label text-label-sm uppercase text-light-primary tabular-nums pt-0.5 whitespace-nowrap">
                        {ev.dateLabel}
                      </span>
                      <div className="flex flex-col gap-0.5 flex-1">
                        <span className="font-title text-title-md text-light-on-surface">
                          {ev.title}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-variant">
                          {ev.timeAndLocation}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <footer
                id="contact"
                className="p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-2"
              >
                <span className="font-label text-label-sm uppercase text-light-secondary">
                  Admissions &amp; Campus Visits
                </span>
                <div className="flex flex-col gap-1.5">
                  <a
                    href={`mailto:${SCHOOL_CONTACT.email}`}
                    className="inline-flex items-center gap-2 font-label text-label-lg text-light-primary hover:underline"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      mail
                    </span>
                    <span className="truncate">{SCHOOL_CONTACT.email}</span>
                  </a>
                  <a
                    href={SCHOOL_CONTACT.phoneHref}
                    className="inline-flex items-center gap-2 font-label text-label-lg text-light-on-surface hover:text-light-primary tabular-nums"
                  >
                    <span
                      className="material-symbols-outlined text-title-md text-light-primary"
                      aria-hidden="true"
                    >
                      call
                    </span>
                    <span>{SCHOOL_CONTACT.phone}</span>
                  </a>
                </div>
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Office Hours: {SCHOOL_CONTACT.hours}
                </span>
              </footer>
            </article>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full bg-light-surface-container-low border-t border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-page-margin py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-title text-title-md text-light-on-surface">
                Maplebrook Sample School
              </span>
              <span className="font-label text-label-sm uppercase text-light-on-secondary-container bg-light-secondary-container px-2 py-0.5 rounded-sm">
                Sample Site
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {SCHOOL_CONTACT.address} • {SCHOOL_CONTACT.phone} • {SCHOOL_CONTACT.email}
            </p>
            <p className="font-body text-label-sm text-light-on-surface-variant">
              This is a sample school website created for demonstration purposes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <a
              href="#academics"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary whitespace-nowrap"
            >
              Academics
            </a>
            <a
              href="#student-life"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary whitespace-nowrap"
            >
              Student Life
            </a>
            <a
              href="#calendar"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary whitespace-nowrap"
            >
              Calendar
            </a>
            <a
              href="?portal=teacher"
              onClick={(e) => {
                e.preventDefault();
                openTeacherPortal();
              }}
              className="font-label text-label-lg text-light-primary hover:underline whitespace-nowrap"
            >
              Teacher &amp; Admin Portal
            </a>
          </div>
        </div>
      </footer>

      {/* Interactive Studio Modal */}
      <ProgramModal program={selectedProgram} onClose={() => setSelectedProgram(null)} />
    </div>
  );
}
