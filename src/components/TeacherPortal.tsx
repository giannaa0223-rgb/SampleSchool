import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { CAMPUS_EVENTS } from '../data/schoolData';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  EVENT_LIMITS,
  formatDateLabelFromIso,
  googleProvider,
  handleFirestoreError,
  OperationType,
  TEACHER_LIMITS,
  teacherKeyFromEmail,
} from '../firebase';

export interface LiveCalendarEvent {
  id: string;
  title: string;
  eventDateIso: string;
  dateLabel: string;
  timeAndLocation: string;
  description: string;
  audience: string;
  createdByUid?: string;
  createdByName?: string;
}

interface AuthorizedTeacherRecord {
  id: string;
  email: string;
  name: string;
  role: 'teacher' | 'admin';
  active: boolean;
}

interface TeacherPortalProps {
  liveEvents: LiveCalendarEvent[];
  eventsLoaded: boolean;
  onBackToSite: () => void;
}

export function TeacherPortal({ liveEvents, eventsLoaded, onBackToSite }: TeacherPortalProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [roleLoading, setRoleLoading] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');

  // Event form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [eventDateIso, setEventDateIso] = useState('2026-11-18');
  const [timeAndLocation, setTimeAndLocation] = useState('');
  const [audience, setAudience] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [formStatus, setFormStatus] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Admin teacher management state
  const [teachers, setTeachers] = useState<AuthorizedTeacherRecord[]>([]);
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [teacherRole, setTeacherRole] = useState<'teacher' | 'admin'>('teacher');
  const [teacherError, setTeacherError] = useState('');
  const [teacherStatus, setTeacherStatus] = useState('');
  const [savingTeacher, setSavingTeacher] = useState(false);

  const [copiedLink, setCopiedLink] = useState(false);

  // Subscribe to Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError('');

      if (!nextUser) {
        setIsAuthorized(false);
        setIsAdmin(false);
        setRoleLoading(false);
        return;
      }

      if (!nextUser.email || !nextUser.emailVerified) {
        setIsAuthorized(false);
        setIsAdmin(false);
        setRoleLoading(false);
        setAuthError('Your Google account email must be verified to access the Teacher Portal.');
        return;
      }

      const normalizedEmail = nextUser.email.trim().toLowerCase();
      if (normalizedEmail === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsAuthorized(true);
        setIsAdmin(true);
        setRoleLoading(false);
        return;
      }

      setRoleLoading(true);
      const key = teacherKeyFromEmail(normalizedEmail);
      const teacherDocPath = `authorizedTeachers/${key}`;
      try {
        const snap = await getDoc(doc(db, 'authorizedTeachers', key));
        if (snap.exists()) {
          const data = snap.data() as { email?: string; active?: boolean; role?: string };
          const activeMatch =
            data.email === normalizedEmail && data.active === true;
          setIsAuthorized(activeMatch);
          setIsAdmin(activeMatch && data.role === 'admin');
        } else {
          setIsAuthorized(false);
          setIsAdmin(false);
        }
      } catch (error) {
        setIsAuthorized(false);
        setIsAdmin(false);
        handleFirestoreError(error, OperationType.GET, teacherDocPath);
      } finally {
        setRoleLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load authorized teachers list ONLY when user is verified Admin
  useEffect(() => {
    if (!authReady || !user || !isAdmin) {
      setTeachers([]);
      return;
    }

    const teachersPath = 'authorizedTeachers';
    const q = query(collection(db, teachersPath), orderBy('email', 'asc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: AuthorizedTeacherRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as {
            email: string;
            name: string;
            role: 'teacher' | 'admin';
            active: boolean;
          };
          return {
            id: docSnap.id,
            email: data.email,
            name: data.name,
            role: data.role,
            active: data.active,
          };
        });
        setTeachers(rows);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, teachersPath);
      },
    );

    return () => unsubscribe();
  }, [authReady, user, isAdmin]);

  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setEditingId(null);
    setFormStatus('');
    setFormError('');
  };

  const handleCopyPortalLink = async () => {
    const portalUrl = `${window.location.origin}/?portal=teacher`;
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setEventDateIso('2026-11-18');
    setTimeAndLocation('');
    setAudience('');
    setDescription('');
    setFormError('');
  };

  const startEdit = (ev: LiveCalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setEventDateIso(ev.eventDateIso);
    setTimeAndLocation(ev.timeAndLocation);
    setAudience(ev.audience || '');
    setDescription(ev.description || '');
    setFormError('');
    setFormStatus('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAuthorized) return;

    const cleanTitle = title.trim().slice(0, EVENT_LIMITS.titleMax);
    const cleanDateIso = eventDateIso.trim();
    const dateLabel = formatDateLabelFromIso(cleanDateIso);
    const cleanTimeLocation = timeAndLocation.trim().slice(0, EVENT_LIMITS.timeLocationMax);
    const cleanAudience = audience.trim().slice(0, EVENT_LIMITS.audienceMax);
    const cleanDescription = description.trim().slice(0, EVENT_LIMITS.descriptionMax);

    if (cleanTitle.length < EVENT_LIMITS.titleMin) {
      setFormError('Please enter an event title (at least 2 characters).');
      return;
    }
    if (!EVENT_LIMITS.dateIsoRegex.test(cleanDateIso) || dateLabel.length < EVENT_LIMITS.dateLabelMin) {
      setFormError('Please select a valid event date.');
      return;
    }
    if (cleanTimeLocation.length < EVENT_LIMITS.timeLocationMin) {
      setFormError('Please enter a time and campus location (e.g., 5:30 PM • Welcome Hall).');
      return;
    }

    setSavingEvent(true);
    setFormError('');
    setFormStatus('');

    try {
      if (editingId) {
        const path = `calendarEvents/${editingId}`;
        try {
          await updateDoc(doc(db, 'calendarEvents', editingId), {
            title: cleanTitle,
            eventDateIso: cleanDateIso,
            dateLabel,
            timeAndLocation: cleanTimeLocation,
            audience: cleanAudience,
            description: cleanDescription,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
        setFormStatus(`Updated "${cleanTitle}" on the public school calendar.`);
      } else {
        const newId = `evt-${Date.now()}`;
        const path = `calendarEvents/${newId}`;
        try {
          await setDoc(doc(db, 'calendarEvents', newId), {
            title: cleanTitle,
            eventDateIso: cleanDateIso,
            dateLabel,
            timeAndLocation: cleanTimeLocation,
            audience: cleanAudience,
            description: cleanDescription,
            createdByUid: user.uid,
            createdByName: (user.displayName || user.email || 'Maplebrook Educator').slice(0, 100),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
        setFormStatus(`Published "${cleanTitle}" to the live school calendar.`);
      }
      resetForm();
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (id: string, eventTitle: string) => {
    if (!user || !isAuthorized) return;
    const path = `calendarEvents/${id}`;
    try {
      await deleteDoc(doc(db, 'calendarEvents', id));
      setConfirmDeleteId(null);
      if (editingId === id) {
        resetForm();
      }
      setFormStatus(`Removed "${eventTitle}" from the school calendar.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleImportSampleEvents = async () => {
    if (!user || !isAuthorized) return;
    setSavingEvent(true);
    setFormError('');
    setFormStatus('');
    try {
      for (const sample of CAMPUS_EVENTS) {
        const path = `calendarEvents/${sample.id}`;
        try {
          await setDoc(doc(db, 'calendarEvents', sample.id), {
            title: sample.title.slice(0, EVENT_LIMITS.titleMax),
            eventDateIso: sample.eventDateIso,
            dateLabel: sample.dateLabel.slice(0, EVENT_LIMITS.dateLabelMax),
            timeAndLocation: sample.timeAndLocation.slice(0, EVENT_LIMITS.timeLocationMax),
            audience: sample.audience.slice(0, EVENT_LIMITS.audienceMax),
            description: sample.description.slice(0, EVENT_LIMITS.descriptionMax),
            createdByUid: user.uid,
            createdByName: (user.displayName || user.email || 'Maplebrook Educator').slice(0, 100),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
      setFormStatus('Imported the 3 starter Maplebrook calendar events for editing.');
    } finally {
      setSavingEvent(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;

    const cleanEmail = teacherEmail.trim().toLowerCase().slice(0, TEACHER_LIMITS.emailMax);
    const cleanName = teacherName.trim().slice(0, TEACHER_LIMITS.nameMax);

    if (
      cleanEmail.length < TEACHER_LIMITS.emailMin ||
      !TEACHER_LIMITS.emailRegex.test(cleanEmail)
    ) {
      setTeacherError('Please enter a valid teacher Google email address.');
      return;
    }
    if (cleanName.length < TEACHER_LIMITS.nameMin) {
      setTeacherError('Please enter the teacher or staff member name.');
      return;
    }

    const key = teacherKeyFromEmail(cleanEmail);
    const path = `authorizedTeachers/${key}`;
    setSavingTeacher(true);
    setTeacherError('');
    setTeacherStatus('');

    try {
      const existingSnap = await getDoc(doc(db, 'authorizedTeachers', key));
      if (existingSnap.exists()) {
        await updateDoc(doc(db, 'authorizedTeachers', key), {
          name: cleanName,
          role: teacherRole,
          active: true,
          updatedAt: serverTimestamp(),
        });
        setTeacherStatus(`Updated access for ${cleanName} (${cleanEmail}).`);
      } else {
        await setDoc(doc(db, 'authorizedTeachers', key), {
          email: cleanEmail,
          name: cleanName,
          role: teacherRole,
          active: true,
          addedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setTeacherStatus(`Added ${cleanName} (${cleanEmail}) as an authorized ${teacherRole}.`);
      }
      setTeacherEmail('');
      setTeacherName('');
      setTeacherRole('teacher');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setSavingTeacher(false);
    }
  };

  const handleToggleTeacherActive = async (teacher: AuthorizedTeacherRecord) => {
    if (!user || !isAdmin) return;
    const path = `authorizedTeachers/${teacher.id}`;
    try {
      await updateDoc(doc(db, 'authorizedTeachers', teacher.id), {
        name: teacher.name,
        role: teacher.role,
        active: !teacher.active,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleRemoveTeacher = async (teacher: AuthorizedTeacherRecord) => {
    if (!user || !isAdmin) return;
    const path = `authorizedTeachers/${teacher.id}`;
    try {
      await deleteDoc(doc(db, 'authorizedTeachers', teacher.id));
      setTeacherStatus(`Removed ${teacher.email} from authorized editors.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 w-full bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-page-margin py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                edit_calendar
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-lg text-light-on-surface whitespace-nowrap">
                Maplebrook Teacher &amp; Admin Portal
              </span>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Live Campus Calendar Editor
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyPortalLink}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-title-md text-light-primary" aria-hidden="true">
                {copiedLink ? 'check' : 'link'}
              </span>
              <span>{copiedLink ? 'Portal Link Copied' : 'Copy Teacher Portal Link'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
              <span>View Public School Site</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant font-label text-label-lg hover:text-light-error hover:border-light-error transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                Sign Out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-page-margin py-section flex flex-col gap-8">
        {!authReady || roleLoading ? (
          <div className="p-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-center">
            <p className="font-body text-body-lg text-light-on-surface-variant">
              Checking educator credentials…
            </p>
          </div>
        ) : !user ? (
          <section className="max-w-xl mx-auto w-full p-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-sm uppercase text-light-secondary">
                Educator Authentication
              </span>
              <h1 className="font-headline text-headline-md text-light-on-surface">
                Sign in to manage the school calendar
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Authorized Maplebrook teachers and administrators can add, edit, and remove campus
                calendar events here without editing code. Changes publish immediately to the
                public website.
              </p>
            </div>

            {authError && (
              <div className="p-3.5 rounded-md bg-light-error-container text-light-on-error-container font-body text-body-md">
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                login
              </span>
              <span>Sign in with Google</span>
            </button>
          </section>
        ) : !isAuthorized ? (
          <section className="max-w-xl mx-auto w-full p-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
            <span className="font-label text-label-sm uppercase text-light-error">
              Access Restricted
            </span>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Your account is not on the teacher editor roster
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              You are signed in as{' '}
              <span className="font-bold text-light-on-surface">{user.email}</span>. Ask your
              school administrator (<span className="font-bold">{BOOTSTRAPPED_ADMIN_EMAIL}</span>)
              to add your Google email address under Authorized Teachers in this portal.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSignOut}
                className="px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low"
              >
                Switch Google Account
              </button>
              <button
                type="button"
                onClick={onBackToSite}
                className="px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
              >
                Return to School Website
              </button>
            </div>
          </section>
        ) : (
          <>
            {/* Signed-in educator summary */}
            <div className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="material-symbols-outlined text-title-lg text-light-primary" aria-hidden="true">
                  verified_user
                </span>
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-light-on-surface">
                    Signed in as {user.displayName || user.email}
                  </span>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {user.email} · Role: {isAdmin ? 'School Administrator' : 'Authorized Teacher'}
                  </span>
                </div>
              </div>
              <span className="font-label text-label-sm text-light-primary tabular-nums">
                {liveEvents.length} live {liveEvents.length === 1 ? 'event' : 'events'} published
              </span>
            </div>

            {/* Event Editor + Live Calendar List */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Form (5 cols) */}
              <section className="lg:col-span-5 p-6 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase text-light-secondary">
                      {editingId ? 'Edit Existing Event' : 'Create Calendar Event'}
                    </span>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      {editingId ? 'Update Event' : 'Add Event to Calendar'}
                    </h2>
                  </div>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="font-label text-label-sm text-light-primary hover:underline whitespace-nowrap"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveEvent} noValidate className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="event-date" className="font-label text-label-lg text-light-on-surface">
                        Event Date
                      </label>
                      <span className="font-label text-label-sm uppercase text-light-primary tabular-nums">
                        Badge: {formatDateLabelFromIso(eventDateIso) || '—'}
                      </span>
                    </div>
                    <input
                      id="event-date"
                      type="date"
                      value={eventDateIso}
                      onChange={(e) => setEventDateIso(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="event-title" className="font-label text-label-lg text-light-on-surface">
                      Event Title
                    </label>
                    <input
                      id="event-title"
                      type="text"
                      maxLength={EVENT_LIMITS.titleMax}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Winter Ceramics & String Concert"
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="event-time-location" className="font-label text-label-lg text-light-on-surface">
                      Time &amp; Campus Location
                    </label>
                    <input
                      id="event-time-location"
                      type="text"
                      maxLength={EVENT_LIMITS.timeLocationMax}
                      value={timeAndLocation}
                      onChange={(e) => setTimeAndLocation(e.target.value)}
                      placeholder="e.g., 5:30 PM • Studio & Courtyard"
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="event-audience" className="font-label text-label-lg text-light-on-surface">
                      Grade Band or Audience (Optional)
                    </label>
                    <input
                      id="event-audience"
                      type="text"
                      maxLength={EVENT_LIMITS.audienceMax}
                      value={audience}
                      onChange={(e) => setAudience(e.target.value)}
                      placeholder="e.g., All Grades K–5 Families"
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="event-description" className="font-label text-label-lg text-light-on-surface">
                      Details / Note (Optional)
                    </label>
                    <textarea
                      id="event-description"
                      rows={3}
                      maxLength={EVENT_LIMITS.descriptionMax}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Short note for families visiting the campus calendar."
                      className="w-full px-3.5 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>

                  {formError && (
                    <p className="font-label text-label-sm text-light-error">{formError}</p>
                  )}
                  {formStatus && (
                    <p className="font-label text-label-sm text-light-primary">{formStatus}</p>
                  )}

                  <button
                    type="submit"
                    disabled={savingEvent}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      {editingId ? 'save' : 'add'}
                    </span>
                    <span>
                      {savingEvent
                        ? 'Saving…'
                        : editingId
                          ? 'Save Event Changes'
                          : 'Publish Event to Website'}
                    </span>
                  </button>
                </form>
              </section>

              {/* Published Events List (7 cols) */}
              <section className="lg:col-span-7 p-6 rounded-md bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-label text-label-sm uppercase text-light-secondary">
                      Published on Maplebrook Website
                    </span>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      Campus Calendar Events
                    </h2>
                  </div>

                  {eventsLoaded && liveEvents.length === 0 && (
                    <button
                      type="button"
                      disabled={savingEvent}
                      onClick={handleImportSampleEvents}
                      className="px-4 py-2 rounded-md bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors duration-state-change whitespace-nowrap shrink-0"
                    >
                      Import 3 Starter Events
                    </button>
                  )}
                </div>

                {!eventsLoaded ? (
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Loading live calendar events…
                  </p>
                ) : liveEvents.length === 0 ? (
                  <div className="p-5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-2">
                    <p className="font-title text-title-md text-light-on-surface">
                      No custom events in database yet
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      The public website is currently showing the 3 starter sample events. Add a new
                      event on the left, or click <strong>Import 3 Starter Events</strong> above to
                      edit or remove them.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {liveEvents.map((ev) => (
                      <article
                        key={ev.id}
                        className="p-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-4 min-w-0">
                          <span className="font-label text-label-sm uppercase text-light-primary tabular-nums pt-1 whitespace-nowrap">
                            {ev.dateLabel}
                          </span>
                          <div className="flex flex-col gap-1 min-w-0">
                            <h3 className="font-title text-title-md text-light-on-surface">
                              {ev.title}
                            </h3>
                            <p className="font-body text-body-md text-light-on-surface-variant">
                              {ev.timeAndLocation}
                              {ev.audience ? ` · ${ev.audience}` : ''}
                            </p>
                            {ev.description && (
                              <p className="font-body text-label-sm text-light-on-surface-variant">
                                {ev.description}
                              </p>
                            )}
                            {ev.createdByName && (
                              <span className="font-label text-label-sm text-light-outline">
                                Posted by {ev.createdByName}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(ev)}
                            className="px-3 py-1.5 rounded-md bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container transition-colors whitespace-nowrap"
                          >
                            Edit
                          </button>

                          {confirmDeleteId === ev.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDeleteEvent(ev.id, ev.title)}
                                className="px-3 py-1.5 rounded-md bg-light-error text-light-on-error font-label text-label-sm whitespace-nowrap"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-on-surface whitespace-nowrap"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(ev.id)}
                              className="px-3 py-1.5 rounded-md bg-light-surface-container-lowest text-light-error border border-light-outline-variant font-label text-label-sm hover:bg-light-error-container transition-colors whitespace-nowrap"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Admin-only Authorized Teachers Management */}
            {isAdmin && (
              <section className="p-6 md:p-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm uppercase text-light-secondary">
                    Administrator Controls
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Authorized Teachers &amp; Staff Editors
                  </h2>
                  <p className="font-body text-body-md text-light-on-surface-variant max-w-2xl">
                    Add teachers&apos; Google email addresses below so they can sign in to{' '}
                    <span className="font-mono text-label-sm">/?portal=teacher</span> and add or
                    update calendar events without touching code.
                  </p>
                </div>

                <form
                  onSubmit={handleAddTeacher}
                  noValidate
                  className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
                >
                  <div className="md:col-span-4 flex flex-col gap-1.5">
                    <label htmlFor="teacher-name" className="font-label text-label-lg text-light-on-surface">
                      Teacher Name
                    </label>
                    <input
                      id="teacher-name"
                      type="text"
                      maxLength={TEACHER_LIMITS.nameMax}
                      value={teacherName}
                      onChange={(e) => setTeacherName(e.target.value)}
                      placeholder="e.g., Ms. Clara Morales"
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>

                  <div className="md:col-span-4 flex flex-col gap-1.5">
                    <label htmlFor="teacher-email" className="font-label text-label-lg text-light-on-surface">
                      Google Account Email
                    </label>
                    <input
                      id="teacher-email"
                      type="email"
                      maxLength={TEACHER_LIMITS.emailMax}
                      value={teacherEmail}
                      onChange={(e) => setTeacherEmail(e.target.value)}
                      placeholder="teacher@gmail.com"
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    />
                  </div>

                  <div className="md:col-span-2 flex flex-col gap-1.5">
                    <label htmlFor="teacher-role" className="font-label text-label-lg text-light-on-surface">
                      Role
                    </label>
                    <select
                      id="teacher-role"
                      value={teacherRole}
                      onChange={(e) => setTeacherRole(e.target.value as 'teacher' | 'admin')}
                      className="w-full px-3.5 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                    >
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <button
                      type="submit"
                      disabled={savingTeacher}
                      className="w-full px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {savingTeacher ? 'Adding…' : 'Add Editor'}
                    </button>
                  </div>
                </form>

                {teacherError && (
                  <p className="font-label text-label-sm text-light-error">{teacherError}</p>
                )}
                {teacherStatus && (
                  <p className="font-label text-label-sm text-light-primary">{teacherStatus}</p>
                )}

                <div className="flex flex-col divide-y divide-light-outline-variant border-t border-light-outline-variant">
                  <div className="py-3 flex items-center justify-between gap-4">
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-light-on-surface">
                        Primary School Administrator
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant">
                        {BOOTSTRAPPED_ADMIN_EMAIL} · Admin · Active
                      </span>
                    </div>
                    <span className="font-label text-label-sm text-light-primary">Owner</span>
                  </div>

                  {teachers.map((teacher) => (
                    <div
                      key={teacher.id}
                      className="py-3 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="flex flex-col">
                        <span className="font-title text-title-md text-light-on-surface">
                          {teacher.name}
                        </span>
                        <span className="font-body text-body-md text-light-on-surface-variant">
                          {teacher.email} · {teacher.role === 'admin' ? 'Admin' : 'Teacher'} ·{' '}
                          {teacher.active ? 'Active' : 'Paused'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleTeacherActive(teacher)}
                          className="px-3 py-1.5 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant font-label text-label-sm hover:bg-light-surface-container whitespace-nowrap"
                        >
                          {teacher.active ? 'Pause Access' : 'Restore Access'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveTeacher(teacher)}
                          className="px-3 py-1.5 rounded-md bg-light-surface-container-lowest text-light-error border border-light-outline-variant font-label text-label-sm hover:bg-light-error-container whitespace-nowrap"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
