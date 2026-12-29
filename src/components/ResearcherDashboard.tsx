import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  ExternalLink,
  LogOut,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  AUTHOR_EMAIL,
  DEMOGRAPHIC_QUESTIONS,
  PRIMARY_ADMIN_EMAIL,
  SURVEY_INTRO,
  SURVEY_QUESTIONS,
  SURVEY_SECTIONS,
  getOptionLabel,
  type OptionTone,
  type QuestionId,
  type StoredSurveyResponse,
} from '../data/surveyData';
import { downloadResponsesCsv } from '../lib/csvExport';
import {
  addAuthorizedResearcher,
  auth,
  checkResearcherAuthorization,
  deleteSurveyResponseById,
  fetchAuthorizedResearchers,
  fetchSurveyResponses,
  getQuotaUpgradeUrl,
  isPrimaryAdminUser,
  isQuotaError,
  removeAuthorizedResearcher,
  signInResearcherWithGoogle,
  signOutResearcher,
  type ResearcherEntry,
} from '../lib/firebase';
import { QrPosterModal } from './QrPosterModal';

function getBarColorClass(tone: OptionTone): string {
  switch (tone) {
    case 'positive':
      return 'bg-forest';
    case 'negative':
      return 'bg-terracotta';
    case 'neutral':
      return 'bg-neutral-bar';
    case 'accent':
    default:
      return 'bg-navy';
  }
}

export function ResearcherDashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [responses, setResponses] = useState<StoredSurveyResponse[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [showQuotaLink, setShowQuotaLink] = useState(false);

  const [filters, setFilters] = useState<Partial<Record<QuestionId, string>>>({});
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Admin-only tools
  const [researchers, setResearchers] = useState<ResearcherEntry[]>([]);
  const [newResearcherEmail, setNewResearcherEmail] = useState('');
  const [researcherFeedback, setResearcherFeedback] = useState<string | null>(null);
  const [busyResearcher, setBusyResearcher] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showRawTable, setShowRawTable] = useState(false);

  const isPrimaryAdmin = isPrimaryAdminUser(user);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadAllData = useCallback(async (currentUser: User) => {
    setLoadingData(true);
    setDataError(null);
    setShowQuotaLink(false);
    try {
      const rows = await fetchSurveyResponses(1000);
      setResponses(rows);
      if (isPrimaryAdminUser(currentUser)) {
        const list = await fetchAuthorizedResearchers();
        setResearchers(list);
      }
    } catch (error) {
      if (isQuotaError(error)) {
        setShowQuotaLink(true);
        setDataError(
          'Osiągnięto dzienny limit operacji bazy Firestore. Limit odnowi się następnego dnia (północ czasu pacyficznego).',
        );
      } else {
        setDataError('Nie udało się pobrać odpowiedzi z bazy danych. Spróbuj odświeżyć.');
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAuthorized(false);
      setResponses([]);
      setResearchers([]);
      return;
    }

    let cancelled = false;
    setCheckingAccess(true);
    checkResearcherAuthorization(user)
      .then((allowed) => {
        if (cancelled) return;
        setIsAuthorized(allowed);
        if (allowed) {
          void loadAllData(user);
        }
      })
      .catch(() => {
        if (!cancelled) setIsAuthorized(false);
      })
      .finally(() => {
        if (!cancelled) setCheckingAccess(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, loadAllData]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInResearcherWithGoogle();
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('popup-closed-by-user')) return;
      setAuthError('Logowanie przez Google nie powiodło się. Spróbuj ponownie.');
    }
  };

  const handleSignOut = async () => {
    await signOutResearcher();
    setFilters({});
    setConfirmDeleteId(null);
  };

  const handleCopySurveyLink = async () => {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    try {
      await navigator.clipboard.writeText(baseUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Clipboard blocked in sandbox iframe
    }
  };

  const filteredResponses = useMemo(() => {
    return responses.filter((row) =>
      Object.entries(filters).every(([qId, selectedVal]) => {
        if (!selectedVal) return true;
        return row[qId as QuestionId] === selectedVal;
      }),
    );
  }, [responses, filters]);

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  const kpis = useMemo(() => {
    const n = filteredResponses.length;
    if (n === 0) {
      return {
        total: 0,
        positiveOverallPct: '—',
        positiveOverallCount: 0,
        topMotivatorLabel: '—',
        topMotivatorPct: '—',
        higherEdPct: '—',
        higherEdCount: 0,
      };
    }

    const posCount = filteredResponses.filter((r) => r.q13 === 'pozytywnie').length;
    const higherEdCount = filteredResponses.filter((r) => r.q16 === 'wyzsze').length;

    const motivatorCounts: Record<string, number> = {};
    for (const row of filteredResponses) {
      motivatorCounts[row.q12] = (motivatorCounts[row.q12] ?? 0) + 1;
    }
    const topEntry = Object.entries(motivatorCounts).sort((a, b) => b[1] - a[1])[0];

    return {
      total: n,
      positiveOverallPct: `${Math.round((posCount / n) * 100)}%`,
      positiveOverallCount: posCount,
      topMotivatorLabel: topEntry ? getOptionLabel('q12', topEntry[0]) : '—',
      topMotivatorPct: topEntry ? `${Math.round((topEntry[1] / n) * 100)}%` : '—',
      higherEdPct: `${Math.round((higherEdCount / n) * 100)}%`,
      higherEdCount,
    };
  }, [filteredResponses]);

  const handleAddResearcher = async (e: React.FormEvent) => {
    e.preventDefault();
    setResearcherFeedback(null);
    setBusyResearcher(true);
    try {
      await addAuthorizedResearcher(newResearcherEmail);
      setNewResearcherEmail('');
      const updated = await fetchAuthorizedResearchers();
      setResearchers(updated);
      setResearcherFeedback('Dodano konto badacza.');
    } catch (error) {
      setResearcherFeedback(
        error instanceof Error ? error.message : 'Nie udało się dodać adresu e-mail.',
      );
    } finally {
      setBusyResearcher(false);
    }
  };

  const handleRemoveResearcher = async (email: string) => {
    setResearcherFeedback(null);
    try {
      await removeAuthorizedResearcher(email);
      setResearchers((prev) => prev.filter((r) => r.email !== email));
    } catch {
      setResearcherFeedback('Nie udało się usunąć dostępu.');
    }
  };

  const handleDeleteResponse = async (id: string) => {
    try {
      await deleteSurveyResponseById(id);
      setResponses((prev) => prev.filter((r) => r.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setDataError('Nie udało się usunąć wybranej odpowiedzi.');
    }
  };

  if (!authReady || checkingAccess) {
    return (
      <div className="max-w-lg mx-auto py-16 text-center text-sm text-ink-muted">
        Sprawdzanie uprawnień do panelu wyników…
      </div>
    );
  }

  // Unauthenticated gate
  if (!user) {
    return (
      <section className="survey-step-enter max-w-md mx-auto">
        <div className="bg-surface border border-hairline rounded-lg px-7 py-10 text-center shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <div className="w-11 h-11 rounded-full bg-navy-soft text-navy flex items-center justify-center mx-auto mb-5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-2xl font-semibold text-ink mb-2">
            Panel wyników badania
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed mb-6">
            Dostęp do zbiorczych wyników, filtrów krzyżowych oraz eksportu CSV jest
            chroniony i przeznaczony wyłącznie dla autorki badania oraz uprawnionych
            administratorów.
          </p>

          {authError && (
            <p className="mb-4 text-xs text-terracotta bg-terracotta-soft rounded-md px-3 py-2">
              {authError}
            </p>
          )}

          <button
            type="button"
            onClick={handleSignIn}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold bg-navy text-white rounded-md hover:bg-navy-hover transition-colors"
          >
            Zaloguj się przez Google
          </button>
          <p className="mt-4 text-xs text-ink-muted">
            Respondenci wypełniają ankietę bez żadnego logowania.
          </p>
        </div>
      </section>
    );
  }

  // Signed in but unauthorized account
  if (!isAuthorized) {
    return (
      <section className="survey-step-enter max-w-lg mx-auto">
        <div className="bg-surface border border-hairline rounded-lg px-7 py-10 text-center">
          <h1 className="font-serif text-2xl font-semibold text-ink mb-2">
            Brak uprawnień do wyników
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed mb-4">
            Konto <span className="font-mono text-ink">{user.email}</span> nie znajduje
            się na liście osób uprawnionych do przeglądania zebranych ankiet.
          </p>
          <p className="text-xs text-ink-muted mb-6">
            Aby uzyskać dostęp, administrator badania ({PRIMARY_ADMIN_EMAIL}) może dodać
            ten adres w sekcji „Uprawnieni badacze” w panelu wyników.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-stone-soft text-ink rounded-md hover:bg-stone-muted transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Wyloguj się
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="survey-step-enter w-full max-w-6xl mx-auto space-y-6">
      {/* Header row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-hairline">
        <div>
          <p className="text-xs text-ink-muted mb-1">
            {SURVEY_INTRO.institution} · {user.email}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Wyniki badania motywacji
          </h1>
          <p className="text-sm text-ink-secondary mt-1">
            {SURVEY_INTRO.subtitle} — zbiorcza analiza statystyczna
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => user && loadAllData(user)}
            disabled={loadingData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-surface border border-hairline text-ink rounded-md hover:bg-stone-soft transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Odśwież
          </button>
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-surface border border-hairline text-ink rounded-md hover:bg-stone-soft transition-colors whitespace-nowrap"
          >
            <QrCode className="w-3.5 h-3.5" />
            Plakat QR
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={filteredResponses.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-surface border border-hairline text-ink rounded-md hover:bg-stone-soft transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Drukuj raport
          </button>
          <button
            type="button"
            onClick={() => downloadResponsesCsv(filteredResponses, 'labels')}
            disabled={filteredResponses.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-navy text-white rounded-md hover:bg-navy-hover transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            CSV (Excel)
          </button>
          <button
            type="button"
            onClick={() => downloadResponsesCsv(filteredResponses, 'codes')}
            disabled={filteredResponses.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-stone-soft text-ink rounded-md hover:bg-stone-muted transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Kody SPSS
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
            title="Wyloguj się"
          >
            <LogOut className="w-3.5 h-3.5" />
            Wyloguj
          </button>
        </div>
      </div>

      {dataError && (
        <div className="rounded-md bg-terracotta-soft border border-terracotta/25 px-4 py-3 text-sm text-terracotta flex items-start justify-between gap-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{dataError}</span>
          </div>
          {showQuotaLink && (
            <a
              href={getQuotaUpgradeUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium underline whitespace-nowrap shrink-0"
            >
              Konsola Firebase
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-hairline border border-hairline rounded-lg overflow-hidden">
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-ink-muted mb-1">Liczba odpowiedzi</p>
          <p className="font-mono text-3xl font-medium text-ink tabular-nums">
            {kpis.total}
          </p>
          <p className="text-xs text-ink-muted mt-1">
            {activeFilterCount > 0 ? `z ${responses.length} wszystkich` : 'Łącznie w bazie'}
          </p>
        </div>
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-ink-muted mb-1">Ocena pozytywna systemu (P13)</p>
          <p className="font-mono text-3xl font-medium text-forest tabular-nums">
            {kpis.positiveOverallPct}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {kpis.total > 0 ? `${kpis.positiveOverallCount} z ${kpis.total} osób` : 'Brak danych'}
          </p>
        </div>
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-ink-muted mb-1">Główny czynnik motywujący (P12)</p>
          <p className="font-serif text-xl font-semibold text-ink leading-tight min-h-[2.25rem] flex items-center">
            {kpis.topMotivatorLabel}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {kpis.total > 0 ? `Udział: ${kpis.topMotivatorPct}` : 'Brak danych'}
          </p>
        </div>
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-ink-muted mb-1">Wykształcenie wyższe (P16)</p>
          <p className="font-mono text-3xl font-medium text-navy tabular-nums">
            {kpis.higherEdPct}
          </p>
          <p className="text-xs text-ink-muted mt-1 tabular-nums">
            {kpis.total > 0 ? `${kpis.higherEdCount} z ${kpis.total} osób` : 'Brak danych'}
          </p>
        </div>
      </div>

      {/* Empty state */}
      {!loadingData && responses.length === 0 && (
        <div className="bg-surface border border-hairline rounded-lg px-6 py-14 text-center">
          <h2 className="font-serif text-xl font-semibold text-ink mb-2">
            Brak zebranych odpowiedzi
          </h2>
          <p className="text-sm text-ink-secondary max-w-md mx-auto leading-relaxed mb-6">
            Kiedy pierwsi pracownicy wypełnią anonimowy kwestionariusz, tutaj pojawią się
            automatyczne wykresy dla wszystkich 17 pytań oraz gotowy eksport do Excela.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleCopySurveyLink}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-navy text-white rounded-md hover:bg-navy-hover transition-colors"
            >
              {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedLink ? 'Skopiowano link do ankiety' : 'Kopiuj link do ankiety'}
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-stone-soft text-ink rounded-md hover:bg-stone-muted transition-colors"
            >
              <QrCode className="w-4 h-4" />
              Wygeneruj plakat z kodem QR
            </button>
          </div>
        </div>
      )}

      {/* Cross-tab filter bar (shown when responses exist) */}
      {responses.length > 0 && (
        <div className="no-print bg-surface border border-hairline rounded-lg px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <p className="text-xs font-medium text-ink">
              Filtrowanie krzyżowe według metryczki
            </p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => setFilters({})}
                className="text-xs text-navy hover:underline font-medium"
              >
                Wyczyść filtry ({activeFilterCount})
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DEMOGRAPHIC_QUESTIONS.map((dq) => (
              <label key={dq.id} className="block">
                <span className="block text-[11px] text-ink-muted mb-1">
                  {dq.shortLabel}
                </span>
                <select
                  value={filters[dq.id] ?? ''}
                  onChange={(e) =>
                    setFilters((prev) => ({
                      ...prev,
                      [dq.id]: e.target.value || undefined,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs bg-paper border border-hairline rounded-md text-ink focus:border-navy"
                >
                  <option value="">Wszystkie odpowiedzi</option>
                  {dq.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Per-question charts grouped by the 5 thematic parts */}
      {responses.length > 0 && (
        <div className="space-y-8">
          {SURVEY_SECTIONS.map((section) => {
            const sectionQuestions = SURVEY_QUESTIONS.filter(
              (q) => q.sectionId === section.id,
            );
            return (
              <section key={section.id} className="space-y-4">
                <header className="border-b border-hairline pb-2">
                  <p className="text-xs font-mono text-ink-muted">Część {section.roman}</p>
                  <h2 className="font-serif text-xl font-semibold text-ink">
                    {section.title}
                  </h2>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sectionQuestions.map((question) => {
                    const total = filteredResponses.length;
                    return (
                      <article
                        key={question.id}
                        className="print-break-avoid bg-surface border border-hairline rounded-lg p-5"
                      >
                        <h3 className="text-sm font-medium text-ink leading-snug mb-4">
                          <span className="font-mono text-xs text-ink-muted mr-1.5 tabular-nums">
                            P{question.number}.
                          </span>
                          {question.text}
                        </h3>

                        {total === 0 ? (
                          <p className="text-xs text-ink-muted py-2">
                            Brak odpowiedzi spełniających wybrane filtry.
                          </p>
                        ) : (
                          <div className="space-y-3">
                            {question.options.map((option) => {
                              const count = filteredResponses.filter(
                                (row) => row[question.id] === option.value,
                              ).length;
                              const pct = total > 0 ? (count / total) * 100 : 0;
                              const pctRounded = Math.round(pct * 10) / 10;
                              return (
                                <div key={option.value}>
                                  <div className="flex items-baseline justify-between gap-3 text-xs mb-1">
                                    <span className="text-ink-secondary leading-tight">
                                      {option.label}
                                    </span>
                                    <span className="font-mono text-ink tabular-nums shrink-0">
                                      {pctRounded}%{' '}
                                      <span className="text-ink-muted">({count})</span>
                                    </span>
                                  </div>
                                  <div className="h-2 w-full bg-stone-soft rounded-sm overflow-hidden">
                                    <div
                                      className={`h-full ${getBarColorClass(
                                        option.tone,
                                      )} rounded-sm transition-all duration-300`}
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Primary admin tools: Researcher access & test entry cleanup */}
      {isPrimaryAdmin && (
        <div className="no-print space-y-4 pt-6 border-t border-hairline">
          <section className="bg-surface border border-hairline rounded-lg p-5 sm:p-6">
            <h2 className="font-serif text-lg font-semibold text-ink mb-1">
              Uprawnieni badacze
            </h2>
            <p className="text-xs text-ink-muted mb-4">
              Dodaj adres Google autorki pracy (np. Edyty Mazurek), aby mogła logować się
              do panelu wyników i pobierać raporty CSV.
            </p>

            <form onSubmit={handleAddResearcher} className="flex flex-col sm:flex-row gap-2 mb-4">
              <input
                type="email"
                required
                value={newResearcherEmail}
                onChange={(e) => setNewResearcherEmail(e.target.value)}
                placeholder="np. edyta.mazurek@gmail.com"
                className="flex-1 px-3.5 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-muted focus:border-navy"
              />
              <button
                type="submit"
                disabled={busyResearcher}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium bg-navy text-white rounded-md hover:bg-navy-hover transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <UserPlus className="w-4 h-4" />
                Dodaj dostęp
              </button>
            </form>

            {researcherFeedback && (
              <p className="text-xs text-ink-secondary mb-3">{researcherFeedback}</p>
            )}

            <div className="divide-y divide-hairline border-t border-hairline text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="font-mono text-xs text-ink">{PRIMARY_ADMIN_EMAIL}</span>
                <span className="text-xs text-ink-muted">Administrator główny</span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="font-mono text-xs text-ink">{AUTHOR_EMAIL}</span>
                <span className="text-xs text-ink-muted">Autorka badania</span>
              </div>
              {researchers
                .filter((entry) => entry.email.toLowerCase() !== AUTHOR_EMAIL.toLowerCase())
                .map((entry) => (
                  <div key={entry.email} className="py-2.5 flex items-center justify-between gap-4">
                    <span className="font-mono text-xs text-ink">{entry.email}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveResearcher(entry.email)}
                      className="text-xs text-terracotta hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Usuń
                    </button>
                  </div>
                ))}
            </div>
          </section>

          {responses.length > 0 && (
            <section className="bg-surface border border-hairline rounded-lg p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-ink">
                    Pojedyncze zgłoszenia (administracja)
                  </h2>
                  <p className="text-xs text-ink-muted">
                    Pozwala usunąć ewentualne testowe wypełnienia przed właściwym badaniem.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowRawTable((prev) => !prev)}
                  className="px-3.5 py-2 text-xs font-medium bg-stone-soft text-ink rounded-md hover:bg-stone-muted transition-colors whitespace-nowrap"
                >
                  {showRawTable ? 'Ukryj tabelę' : `Pokaż (${responses.length})`}
                </button>
              </div>

              {showRawTable && (
                <div className="mt-4 overflow-x-auto border-t border-hairline">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-hairline text-ink-muted">
                        <th className="py-2.5 pr-4 font-medium">Data</th>
                        <th className="py-2.5 pr-4 font-medium">P13 (Ogólna)</th>
                        <th className="py-2.5 pr-4 font-medium">P12 (Czynnik)</th>
                        <th className="py-2.5 pr-4 font-medium">Metryczka</th>
                        <th className="py-2.5 text-right font-medium">Akcja</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {responses.map((row) => (
                        <tr key={row.id} className="hover:bg-paper">
                          <td className="py-2.5 pr-4 font-mono tabular-nums text-ink-secondary whitespace-nowrap">
                            {row.submittedAt
                              ? row.submittedAt.toLocaleString('pl-PL', {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })
                              : '—'}
                          </td>
                          <td className="py-2.5 pr-4 text-ink">
                            {getOptionLabel('q13', row.q13)}
                          </td>
                          <td className="py-2.5 pr-4 text-ink">
                            {getOptionLabel('q12', row.q12)}
                          </td>
                          <td className="py-2.5 pr-4 text-ink-secondary">
                            {getOptionLabel('q14', row.q14)} ·{' '}
                            {getOptionLabel('q15', row.q15)} ·{' '}
                            {getOptionLabel('q17', row.q17)}
                          </td>
                          <td className="py-2.5 text-right whitespace-nowrap">
                            {confirmDeleteId === row.id ? (
                              <span className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteResponse(row.id)}
                                  className="text-terracotta font-semibold hover:underline"
                                >
                                  Potwierdź
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-ink-muted hover:text-ink"
                                >
                                  Anuluj
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(row.id)}
                                className="text-ink-muted hover:text-terracotta inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Usuń
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <QrPosterModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
}
