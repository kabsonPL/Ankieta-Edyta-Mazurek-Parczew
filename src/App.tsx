import { useCallback, useEffect, useState } from 'react';
import { BarChart3, ArrowLeft } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ResearcherDashboard } from './components/ResearcherDashboard';
import { SurveyForm, type SurveyViewMode } from './components/SurveyForm';
import { SurveyThankYou } from './components/SurveyThankYou';
import { SurveyWelcome } from './components/SurveyWelcome';
import { SURVEY_QUESTIONS, type QuestionId, type SurveyAnswers } from './data/surveyData';
import { isQuotaError, submitAnonymousSurvey } from './lib/firebase';

type AppScreen = 'welcome' | 'survey' | 'thank_you' | 'dashboard';

const DRAFT_STORAGE_KEY = 'parczew_survey_draft_v1';
const SUBMITTED_FLAG_KEY = 'parczew_survey_submitted_v1';

function loadDraft(): SurveyAnswers {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as SurveyAnswers;
    }
    return {};
  } catch {
    return {};
  }
}

function getInitialScreen(): AppScreen {
  const params = new URLSearchParams(window.location.search);
  if (params.get('panel') === 'wyniki' || window.location.hash === '#wyniki') {
    return 'dashboard';
  }
  return 'welcome';
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>(getInitialScreen);
  const [mode, setMode] = useState<SurveyViewMode>('step');
  const [answers, setAnswers] = useState<SurveyAnswers>(() => loadDraft());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [alreadySubmitted, setAlreadySubmitted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SUBMITTED_FLAG_KEY) === '1';
    } catch {
      return false;
    }
  });

  const savedDraftCount = SURVEY_QUESTIONS.filter((q) => Boolean(answers[q.id])).length;
  const hasSavedDraft = savedDraftCount > 0;

  useEffect(() => {
    try {
      if (savedDraftCount > 0 && screen !== 'thank_you') {
        window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(answers));
      } else if (savedDraftCount === 0) {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      }
    } catch {
      // Ignore storage failures in private browsing modes
    }
  }, [answers, savedDraftCount, screen]);

  const navigateTo = useCallback((next: AppScreen) => {
    setScreen(next);
    setSubmitError(null);
    const url = new URL(window.location.href);
    if (next === 'dashboard') {
      url.searchParams.set('panel', 'wyniki');
    } else {
      url.searchParams.delete('panel');
    }
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartFresh = useCallback(
    (selectedMode: SurveyViewMode) => {
      setAnswers({});
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      setMode(selectedMode);
      navigateTo('survey');
    },
    [navigateTo],
  );

  const handleResumeDraft = useCallback(() => {
    setMode('step');
    navigateTo('survey');
  }, [navigateTo]);

  const handleSelectAnswer = useCallback((questionId: QuestionId, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setSubmitError(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      await submitAnonymousSurvey(answers);
      // Clear local draft immediately so nothing remains on shared office computers
      setAnswers({});
      setAlreadySubmitted(true);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        window.localStorage.setItem(SUBMITTED_FLAG_KEY, '1');
      } catch {
        // ignore
      }
      navigateTo('thank_you');
    } catch (error) {
      if (isQuotaError(error)) {
        setSubmitError(
          'Osiągnięto dzienny limit zapisów w bazie danych. Spróbuj ponownie jutro lub poinformuj autorkę badania.',
        );
      } else {
        setSubmitError(
          'Wystąpił chwilowy błąd połączenia. Twoje zaznaczone odpowiedzi pozostały bezpieczne — spróbuj wysłać ponownie.',
        );
      }
    } finally {
      setSubmitting(false);
    }
  }, [answers, navigateTo]);

  return (
    <ErrorBoundary>
      <div className="survey-app-shell min-h-screen flex flex-col bg-paper text-ink">
        {/* Clean 3-zone top bar contract */}
        <header className="no-print border-b border-hairline bg-paper">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => navigateTo('welcome')}
              className="font-serif text-lg font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 hover:text-navy transition-colors"
            >
              Ankieta Parczew
            </button>

            <nav className="hidden md:flex items-center gap-6 text-sm text-ink-secondary">
              <button
                type="button"
                onClick={() => navigateTo('welcome')}
                className={`whitespace-nowrap shrink-0 hover:text-ink hover:underline underline-offset-4 transition-colors ${
                  screen === 'welcome' ? 'text-ink font-medium' : ''
                }`}
              >
                Wstęp
              </button>
              <button
                type="button"
                onClick={() =>
                  hasSavedDraft ? handleResumeDraft() : handleStartFresh('step')
                }
                className={`whitespace-nowrap shrink-0 hover:text-ink hover:underline underline-offset-4 transition-colors ${
                  screen === 'survey' ? 'text-ink font-medium' : ''
                }`}
              >
                Kwestionariusz
              </button>
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className={`whitespace-nowrap shrink-0 hover:text-ink hover:underline underline-offset-4 transition-colors ${
                  screen === 'dashboard' ? 'text-ink font-medium' : ''
                }`}
              >
                Panel wyników
              </button>
            </nav>

            <div className="flex items-center shrink-0">
              {screen === 'dashboard' ? (
                <button
                  type="button"
                  onClick={() => navigateTo('welcome')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-ink bg-stone-soft rounded-md hover:bg-stone-muted transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Wróć do ankiety
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => navigateTo('dashboard')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-ink bg-stone-soft rounded-md hover:bg-stone-muted transition-colors whitespace-nowrap shrink-0"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Wyniki
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {screen === 'welcome' && (
            <SurveyWelcome
              hasSavedDraft={hasSavedDraft}
              savedDraftCount={savedDraftCount}
              alreadySubmitted={alreadySubmitted}
              onStart={handleStartFresh}
              onResumeDraft={handleResumeDraft}
            />
          )}

          {screen === 'survey' && (
            <SurveyForm
              answers={answers}
              mode={mode}
              submitting={submitting}
              submitError={submitError}
              onChangeMode={setMode}
              onSelectAnswer={handleSelectAnswer}
              onSubmit={handleSubmit}
              onBackToWelcome={() => navigateTo('welcome')}
            />
          )}

          {screen === 'thank_you' && (
            <SurveyThankYou
              onStartAnother={() => handleStartFresh('step')}
              onGoHome={() => navigateTo('welcome')}
            />
          )}

          {screen === 'dashboard' && <ResearcherDashboard />}
        </main>

        <footer className="no-print border-t border-hairline mt-auto">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
            <span>Badanie naukowe · Uniwersytet WSEI · Urząd Miejski w Parczewie</span>
            <button
              type="button"
              onClick={() => navigateTo(screen === 'dashboard' ? 'welcome' : 'dashboard')}
              className="hover:text-navy underline-offset-4 hover:underline transition-colors whitespace-nowrap"
            >
              {screen === 'dashboard' ? 'Przejdź do ankiety' : 'Panel wyników dla autorki'}
            </button>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
