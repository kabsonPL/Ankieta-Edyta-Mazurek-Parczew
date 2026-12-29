import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ListChecks,
  Lock,
  Send,
  SquareStack,
} from 'lucide-react';
import {
  SURVEY_QUESTIONS,
  SURVEY_SECTIONS,
  getOptionLabel,
  validateCompleteAnswers,
  type QuestionId,
  type SurveyAnswers,
  type SurveyQuestion,
} from '../data/surveyData';

export type SurveyViewMode = 'step' | 'all';

interface SurveyFormProps {
  answers: SurveyAnswers;
  mode: SurveyViewMode;
  submitting: boolean;
  submitError: string | null;
  onChangeMode: (mode: SurveyViewMode) => void;
  onSelectAnswer: (questionId: QuestionId, value: string) => void;
  onSubmit: () => void;
  onBackToWelcome: () => void;
}

export function SurveyForm({
  answers,
  mode,
  submitting,
  submitError,
  onChangeMode,
  onSelectAnswer,
  onSubmit,
  onBackToWelcome,
}: SurveyFormProps) {
  const [stepIndex, setStepIndex] = useState<number>(() => {
    const firstUnanswered = SURVEY_QUESTIONS.findIndex((q) => !answers[q.id]);
    return firstUnanswered === -1 ? SURVEY_QUESTIONS.length : firstUnanswered;
  });
  const [missingIds, setMissingIds] = useState<QuestionId[]>([]);
  const advanceTimerRef = useRef<number | null>(null);

  const totalQuestions = SURVEY_QUESTIONS.length;
  const isReviewStep = stepIndex >= totalQuestions;
  const currentQuestion = !isReviewStep ? SURVEY_QUESTIONS[stepIndex] : null;

  const answeredCount = useMemo(
    () => SURVEY_QUESTIONS.filter((q) => Boolean(answers[q.id])).length,
    [answers],
  );
  const progressRatio = answeredCount / totalQuestions;

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearAdvanceTimer();
  }, [clearAdvanceTimer]);

  const handleOptionPick = useCallback(
    (question: SurveyQuestion, value: string) => {
      onSelectAnswer(question.id, value);
      setMissingIds((prev) => prev.filter((id) => id !== question.id));

      if (mode === 'step') {
        clearAdvanceTimer();
        advanceTimerRef.current = window.setTimeout(() => {
          setStepIndex((prev) => {
            if (prev >= totalQuestions) return prev;
            return prev + 1;
          });
          advanceTimerRef.current = null;
        }, 230);
      }
    },
    [clearAdvanceTimer, mode, onSelectAnswer, totalQuestions],
  );

  const goToStep = useCallback(
    (index: number) => {
      clearAdvanceTimer();
      setStepIndex(Math.max(0, Math.min(totalQuestions, index)));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [clearAdvanceTimer, totalQuestions],
  );

  const handleAttemptSubmit = useCallback(() => {
    clearAdvanceTimer();
    const missing = validateCompleteAnswers(answers);
    if (missing.length > 0) {
      setMissingIds(missing);
      if (mode === 'all') {
        const el = document.getElementById(`question-${missing[0]}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      return;
    }
    setMissingIds([]);
    onSubmit();
  }, [answers, clearAdvanceTimer, mode, onSubmit]);

  // Keyboard shortcuts in step-by-step mode (1-5 to select, Enter/Arrows to navigate)
  useEffect(() => {
    if (mode !== 'step') return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (currentQuestion) {
        const numeric = Number(event.key);
        if (
          Number.isInteger(numeric) &&
          numeric >= 1 &&
          numeric <= currentQuestion.options.length
        ) {
          event.preventDefault();
          handleOptionPick(currentQuestion, currentQuestion.options[numeric - 1].value);
          return;
        }
      }

      if (event.key === 'ArrowRight' || (event.key === 'Enter' && !isReviewStep)) {
        if (currentQuestion && answers[currentQuestion.id]) {
          event.preventDefault();
          goToStep(stepIndex + 1);
        }
      } else if (event.key === 'ArrowLeft') {
        if (stepIndex > 0) {
          event.preventDefault();
          goToStep(stepIndex - 1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [answers, currentQuestion, goToStep, handleOptionPick, isReviewStep, mode, stepIndex]);

  const currentSectionId = currentQuestion?.sectionId ?? 'metryczka';

  return (
    <div className="w-full max-w-3xl mx-auto">
      {/* Survey toolbar (below header — keeps global top bar clean) */}
      <div className="mb-6 bg-surface border border-hairline rounded-lg px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 text-xs text-ink-muted">
            <button
              type="button"
              onClick={onBackToWelcome}
              className="inline-flex items-center gap-1.5 font-medium text-ink-secondary hover:text-navy transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              List przewodni
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-ink">
              {answeredCount} / {totalQuestions}
            </span>
            <span className="hidden sm:inline">udzielonych odpowiedzi</span>
          </div>

          <div
            className="inline-flex items-center gap-1 p-0.5 bg-stone-soft rounded-md"
            role="tablist"
            aria-label="Tryb wypełniania ankiety"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'step'}
              onClick={() => {
                clearAdvanceTimer();
                onChangeMode('step');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'step'
                  ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <SquareStack className="w-3.5 h-3.5" />
              Krok po kroku
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'all'}
              onClick={() => {
                clearAdvanceTimer();
                onChangeMode('all');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                mode === 'all'
                  ? 'bg-surface text-ink shadow-[0_1px_2px_rgba(28,25,23,0.08)]'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Wszystkie pytania
            </button>
          </div>
        </div>

        {/* Hairline progress bar animated via compositor transform */}
        <div
          className="h-1 w-full bg-stone-muted rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={answeredCount}
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-label="Postęp wypełniania ankiety"
        >
          <div
            className="h-full bg-navy origin-left transition-transform duration-200 ease-out"
            style={{ transform: `scaleX(${Math.max(0.02, progressRatio)})` }}
          />
        </div>

        {/* Clean typographic section index */}
        <nav
          aria-label="Części kwestionariusza"
          className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs"
        >
          {SURVEY_SECTIONS.map((section) => {
            const sectionQuestions = SURVEY_QUESTIONS.filter(
              (q) => q.sectionId === section.id,
            );
            const sectionComplete = sectionQuestions.every((q) => Boolean(answers[q.id]));
            const isActive =
              mode === 'step' && !isReviewStep && currentSectionId === section.id;

            return (
              <button
                key={section.id}
                type="button"
                onClick={() => {
                  const firstIdx = SURVEY_QUESTIONS.findIndex(
                    (q) => q.sectionId === section.id,
                  );
                  if (mode === 'step') {
                    goToStep(firstIdx);
                  } else {
                    const el = document.getElementById(`section-${section.id}`);
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className={`inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-navy font-semibold underline underline-offset-4'
                    : sectionComplete
                      ? 'text-forest hover:text-navy'
                      : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span className="font-mono text-[11px]">{section.roman}.</span>
                <span>{section.shortTitle}</span>
                {sectionComplete && <Check className="w-3 h-3" aria-hidden="true" />}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mode 1: Step-by-step focused questionnaire */}
      {mode === 'step' && currentQuestion && (
        <section
          key={currentQuestion.id}
          className="survey-step-enter bg-surface border border-hairline rounded-lg px-6 py-8 sm:px-10 sm:py-10 shadow-[0_1px_2px_rgba(28,25,23,0.04)]"
        >
          {(() => {
            const section = SURVEY_SECTIONS.find(
              (s) => s.id === currentQuestion.sectionId,
            );
            const selectedValue = answers[currentQuestion.id];
            const isMissing = missingIds.includes(currentQuestion.id);

            return (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted mb-5">
                  <span>
                    Część {section?.roman} · {section?.title}
                  </span>
                  <span className="font-mono tabular-nums text-ink-secondary">
                    Pytanie {String(currentQuestion.number).padStart(2, '0')} /{' '}
                    {totalQuestions}
                  </span>
                </div>

                <h2
                  className="font-serif text-[clamp(1.35rem,2.4vw,1.75rem)] font-medium leading-[1.35] text-ink mb-7"
                  style={{ textWrap: 'balance' }}
                >
                  {currentQuestion.number}. {currentQuestion.text}
                </h2>

                {isMissing && (
                  <p className="mb-4 text-sm text-terracotta flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Wybierz jedną z odpowiedzi, aby przejść dalej.
                  </p>
                )}

                <div
                  role="radiogroup"
                  aria-label={currentQuestion.text}
                  className="space-y-2.5"
                >
                  {currentQuestion.options.map((option, optIdx) => {
                    const isSelected = selectedValue === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleOptionPick(currentQuestion, option.value)}
                        className={`w-full min-h-[54px] px-4 py-3.5 rounded-md border text-left flex items-center justify-between gap-4 transition-colors duration-150 ${
                          isSelected
                            ? 'bg-navy-soft border-navy text-ink'
                            : 'bg-surface border-hairline text-ink-secondary hover:border-hairline-strong hover:bg-paper'
                        }`}
                      >
                        <span className="flex items-center gap-3.5">
                          <span
                            className={`w-5 h-5 shrink-0 rounded-[4px] border flex items-center justify-center transition-colors ${
                              isSelected
                                ? 'bg-navy border-navy text-white'
                                : 'border-hairline-strong bg-white'
                            }`}
                            aria-hidden="true"
                          >
                            {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                          <span
                            className={`text-[0.98rem] leading-snug ${
                              isSelected ? 'font-semibold text-ink' : 'font-normal text-ink'
                            }`}
                          >
                            {option.label}
                          </span>
                        </span>
                        <span
                          className="hidden sm:inline-flex items-center justify-center w-6 h-6 rounded border border-hairline text-[11px] font-mono text-ink-muted shrink-0"
                          aria-hidden="true"
                        >
                          {optIdx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 pt-6 border-t border-hairline flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      stepIndex === 0 ? onBackToWelcome() : goToStep(stepIndex - 1)
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-ink-secondary rounded-md hover:bg-stone-soft hover:text-ink transition-colors whitespace-nowrap"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    {stepIndex === 0 ? 'Wstęp' : 'Poprzednie'}
                  </button>

                  <span className="hidden md:inline text-xs text-ink-muted">
                    Skrót: klawisze 1–{currentQuestion.options.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      if (!answers[currentQuestion.id]) {
                        setMissingIds([currentQuestion.id]);
                        return;
                      }
                      goToStep(stepIndex + 1);
                    }}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                      answers[currentQuestion.id]
                        ? 'bg-navy text-white hover:bg-navy-hover'
                        : 'bg-stone-soft text-ink-muted hover:bg-stone-muted hover:text-ink'
                    }`}
                  >
                    {stepIndex === totalQuestions - 1 ? 'Przejdź do wysłania' : 'Dalej'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            );
          })()}
        </section>
      )}

      {/* Mode 1: Final review & anonymous submit screen */}
      {mode === 'step' && isReviewStep && (
        <section className="survey-step-enter bg-surface border border-hairline rounded-lg px-6 py-8 sm:px-10 sm:py-10 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
          <p className="text-xs font-mono tracking-wider uppercase text-ink-muted mb-2">
            Podsumowanie przed wysłaniem
          </p>
          <h2 className="font-serif text-2xl sm:text-[1.85rem] font-semibold text-ink mb-2">
            Sprawdź kompletność odpowiedzi
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed mb-6">
            {answeredCount === totalQuestions
              ? 'Wszystkie 17 pytań zostało uzupełnionych. Możesz teraz wysłać swoją anonimową ankietę lub kliknąć wybrane pytanie, aby zmienić odpowiedź.'
              : `Brakuje jeszcze odpowiedzi na ${totalQuestions - answeredCount} pytań. Kliknij zaznaczone wiersze poniżej, aby je uzupełnić.`}
          </p>

          {submitError && (
            <div className="mb-6 rounded-md bg-terracotta-soft border border-terracotta/25 px-4 py-3 text-sm text-terracotta flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Nie udało się wysłać ankiety</p>
                <p className="text-xs mt-0.5 opacity-90">{submitError}</p>
              </div>
            </div>
          )}

          <div className="divide-y divide-hairline border-y border-hairline mb-7">
            {SURVEY_QUESTIONS.map((q, idx) => {
              const val = answers[q.id];
              const isMissing = !val;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className="w-full py-3 text-left flex items-start justify-between gap-4 hover:bg-paper transition-colors px-2 -mx-2 rounded"
                >
                  <span className="text-sm text-ink-secondary leading-snug">
                    <span className="font-mono text-xs text-ink-muted mr-2 tabular-nums">
                      {String(q.number).padStart(2, '0')}.
                    </span>
                    {q.shortLabel}
                  </span>
                  <span
                    className={`text-sm text-right shrink-0 ${
                      isMissing ? 'text-terracotta font-medium' : 'text-ink font-medium'
                    }`}
                  >
                    {val ? getOptionLabel(q.id, val) : 'Brak odpowiedzi'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-start gap-2.5 text-xs text-ink-muted mb-6">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-navy" />
            <p className="leading-relaxed">
              Po wysłaniu zapisywane są wyłącznie powyższe 17 odpowiedzi oraz data
              wysłania. Formularz nie zapisuje żadnych danych osobowych ani identyfikatora
              przeglądarki.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
            <button
              type="button"
              onClick={() => goToStep(totalQuestions - 1)}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-ink-secondary rounded-md hover:bg-stone-soft hover:text-ink transition-colors disabled:opacity-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Wróć do pytania 17
            </button>

            <button
              type="button"
              onClick={handleAttemptSubmit}
              disabled={submitting || answeredCount < totalQuestions}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-navy rounded-md hover:bg-navy-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Wysyłanie ankiety…' : 'Wyślij anonimową ankietę'}
            </button>
          </div>
        </section>
      )}

      {/* Mode 2: Classic full scrollable questionnaire */}
      {mode === 'all' && (
        <div className="survey-step-enter space-y-6">
          {SURVEY_SECTIONS.map((section) => {
            const sectionQuestions = SURVEY_QUESTIONS.filter(
              (q) => q.sectionId === section.id,
            );
            return (
              <section
                key={section.id}
                id={`section-${section.id}`}
                className="bg-surface border border-hairline rounded-lg px-6 py-7 sm:px-9 sm:py-8 shadow-[0_1px_2px_rgba(28,25,23,0.04)] scroll-mt-6"
              >
                <header className="pb-5 mb-6 border-b border-hairline">
                  <p className="text-xs font-mono tracking-wider uppercase text-ink-muted mb-1">
                    Część {section.roman}
                  </p>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-ink">
                    {section.title}
                  </h2>
                  <p className="text-sm text-ink-muted mt-1">{section.description}</p>
                </header>

                <div className="space-y-8">
                  {sectionQuestions.map((question) => {
                    const selected = answers[question.id];
                    const isMissing = missingIds.includes(question.id);
                    return (
                      <fieldset
                        key={question.id}
                        id={`question-${question.id}`}
                        className={`scroll-mt-20 rounded-md transition-colors ${
                          isMissing ? 'ring-1 ring-terracotta/50 p-3 -mx-3 bg-terracotta-soft/35' : ''
                        }`}
                      >
                        <legend className="font-medium text-[0.99rem] leading-relaxed text-ink mb-3">
                          <span className="font-mono text-xs text-ink-muted mr-2 tabular-nums">
                            {question.number}.
                          </span>
                          {question.text}
                        </legend>
                        {isMissing && (
                          <p className="text-xs text-terracotta mb-2.5 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" />
                            To pytanie wymaga zaznaczenia jednej odpowiedzi.
                          </p>
                        )}
                        <div className="space-y-2">
                          {question.options.map((option) => {
                            const isSelected = selected === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() => handleOptionPick(question, option.value)}
                                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-md border text-left flex items-center gap-3 transition-colors ${
                                  isSelected
                                    ? 'bg-navy-soft border-navy text-ink'
                                    : 'bg-surface border-hairline text-ink-secondary hover:border-hairline-strong hover:bg-paper'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 shrink-0 rounded-[3px] border flex items-center justify-center ${
                                    isSelected
                                      ? 'bg-navy border-navy text-white'
                                      : 'border-hairline-strong bg-white'
                                  }`}
                                  aria-hidden="true"
                                >
                                  {isSelected && <Check className="w-3 h-3 stroke-[2.6]" />}
                                </span>
                                <span
                                  className={`text-sm ${
                                    isSelected ? 'font-semibold text-ink' : 'text-ink'
                                  }`}
                                >
                                  {option.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              </section>
            );
          })}

          <div className="bg-surface border border-hairline rounded-lg px-6 py-6 sm:px-9">
            {missingIds.length > 0 && (
              <div className="mb-4 rounded-md bg-terracotta-soft border border-terracotta/25 px-4 py-3 text-sm text-terracotta flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  Uzupełnij brakujące pytania przed wysłaniem (pozostało:{' '}
                  <strong className="tabular-nums">{missingIds.length}</strong>).
                </span>
              </div>
            )}

            {submitError && (
              <div className="mb-4 rounded-md bg-terracotta-soft border border-terracotta/25 px-4 py-3 text-sm text-terracotta flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-2 text-xs text-ink-muted max-w-md">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-navy" />
                <span>
                  Ankieta jest całkowicie anonimowa. Zapisywane są wyłącznie odpowiedzi na
                  17 pytań oraz data zgłoszenia.
                </span>
              </div>
              <button
                type="button"
                onClick={handleAttemptSubmit}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-navy rounded-md hover:bg-navy-hover transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Wysyłanie…' : `Wyślij ankietę (${answeredCount}/${totalQuestions})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
