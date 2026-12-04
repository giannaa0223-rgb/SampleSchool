import { useEffect } from 'react';
import { SCHOOL_CONTACT, type StudioProgram } from '../data/schoolData';
import { ResilientImage } from './ResilientImage';

interface ProgramModalProps {
  program: StudioProgram | null;
  onClose: () => void;
}

const TONE_CLASS_MAP: Record<StudioProgram['categoryTone'], string> = {
  secondary: 'text-light-secondary',
  primary: 'text-light-primary',
  tertiary: 'text-light-tertiary',
};

export function ProgramModal({ program, onClose }: ProgramModalProps) {
  useEffect(() => {
    if (!program) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [program, onClose]);

  if (!program) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="program-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 w-full bg-light-surface-container border-b border-light-outline-variant shrink-0">
          <ResilientImage
            src={program.imageUrl}
            alt={program.imageAlt}
            fallbackIcon={program.fallbackIcon}
            fallbackLabel={program.title}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close studio details"
            className="absolute top-3 right-3 w-10 h-10 rounded-md bg-light-surface-container-lowest/95 text-light-on-surface border border-light-outline-variant flex items-center justify-center hover:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 md:p-8 overflow-y-auto flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <span
              className={`font-label text-label-sm uppercase ${TONE_CLASS_MAP[program.categoryTone]}`}
            >
              {program.category}
            </span>
            <h2
              id="program-modal-title"
              className="font-headline text-headline-md text-light-on-surface"
            >
              {program.title}
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant pt-1">
              {program.description}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant">
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                Faculty Lead
              </span>
              <span className="font-title text-label-lg text-light-on-surface">
                {program.facultyLead}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                Location
              </span>
              <span className="font-title text-label-lg text-light-on-surface">
                {program.roomLocation}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                Cadence
              </span>
              <span className="font-title text-label-lg text-light-on-surface">
                {program.weeklyCadence}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase text-light-primary">
                Grades K–2 Focus
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {program.k2Focus}
              </p>
            </div>
            <div className="p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-1.5">
              <span className="font-label text-label-sm uppercase text-light-secondary">
                Grades 3–5 Focus
              </span>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {program.upperFocus}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              Studio Materials & Tools
            </span>
            <p className="font-body text-body-md text-light-on-surface">
              {program.materials.join(' · ')}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-light-surface-container-low border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="font-body text-label-sm text-light-on-surface-variant">
            Questions? Call{' '}
            <a
              href={SCHOOL_CONTACT.phoneHref}
              className="font-label text-light-primary hover:underline tabular-nums"
            >
              {SCHOOL_CONTACT.phone}
            </a>
          </div>
          <div className="flex items-center gap-3">
            <a
              href={`mailto:${SCHOOL_CONTACT.email}`}
              className="px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Email Admissions
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
