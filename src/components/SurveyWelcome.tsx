import { ArrowRight, Lock } from 'lucide-react';
import { SURVEY_INTRO } from '../data/surveyData';

interface SurveyWelcomeProps {
  hasSavedDraft: boolean;
  savedDraftCount: number;
  alreadySubmitted: boolean;
  onStart: (mode: 'step' | 'all') => void;
  onResumeDraft: () => void;
}

export function SurveyWelcome({
  hasSavedDraft,
  savedDraftCount,
  alreadySubmitted,
  onStart,
  onResumeDraft,
}: SurveyWelcomeProps) {
  return (
    <article className="survey-step-enter w-full max-w-2xl mx-auto">
      <div className="bg-surface border border-hairline rounded-lg px-6 py-9 sm:px-12 sm:py-12 shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-ink-muted mb-5">
          <span>{SURVEY_INTRO.institution}</span>
          <span aria-hidden="true">·</span>
          <span>Badanie anonimowe</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">17 pytań</span>
          <span aria-hidden="true">·</span>
          <span>ok. 5 minut</span>
        </div>

        <header className="pb-7 border-b border-hairline">
          <p className="text-sm font-medium text-navy mb-2">{SURVEY_INTRO.title}</p>
          <h1
            className="font-serif text-[clamp(1.85rem,3.4vw,2.65rem)] font-semibold leading-[1.16] tracking-[-0.015em] text-ink"
            style={{ textWrap: 'balance' }}
          >
            {SURVEY_INTRO.subtitle}
          </h1>
        </header>

        <div className="py-7 space-y-4 font-serif text-[1.0625rem] leading-[1.78] text-ink-secondary">
          <p className="italic text-ink">{SURVEY_INTRO.salutation}</p>
          {SURVEY_INTRO.paragraphs.map((paragraph, idx) => (
            <p
              key={idx}
              className={
                idx === 0
                  ? 'first-letter:text-[2.9rem] first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:leading-[0.82] first-letter:mr-2.5 first-letter:mt-1 first-letter:text-navy'
                  : undefined
              }
            >
              {paragraph}
            </p>
          ))}
          <p className="italic text-ink pt-1">{SURVEY_INTRO.closing}</p>
          <p className="text-sm font-sans text-ink-muted pt-1">
            — {SURVEY_INTRO.author}
          </p>
        </div>

        <div className="py-5 border-t border-hairline text-sm leading-relaxed text-ink-secondary">
          <p className="font-medium text-ink mb-1">Instrukcja wypełnienia</p>
          <p>{SURVEY_INTRO.instruction}</p>
        </div>

        {alreadySubmitted && !hasSavedDraft && (
          <div className="mb-6 rounded-md bg-stone-soft px-4 py-3 text-sm text-ink-secondary">
            W tej przeglądarce zapisano już wcześniej wysłaną ankietę. Jeśli z tego
            komputera korzysta kolejna osoba, można bezpiecznie rozpocząć nowe wypełnienie.
          </div>
        )}

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center gap-3">
          {hasSavedDraft ? (
            <>
              <button
                type="button"
                onClick={onResumeDraft}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-navy rounded-md hover:bg-navy-hover transition-colors whitespace-nowrap shrink-0"
              >
                Kontynuuj ankietę ({savedDraftCount}/17)
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStart('step')}
                className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-medium text-ink-secondary bg-stone-soft rounded-md hover:bg-stone-muted hover:text-ink transition-colors whitespace-nowrap shrink-0"
              >
                Zacznij od nowa
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onStart('step')}
                className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-semibold text-white bg-navy rounded-md hover:bg-navy-hover transition-colors whitespace-nowrap shrink-0"
              >
                Rozpocznij ankietę
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onStart('all')}
                className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-medium text-ink-secondary hover:text-navy underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
              >
                Pokaż wszystkie pytania naraz
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 px-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 shrink-0" />
          Nie zbieramy nazwiska, adresu e-mail, adresu IP ani danych urządzenia.
        </span>
        <span>Wyniki wyłącznie do zbiorczej analizy statystycznej.</span>
      </div>
    </article>
  );
}
