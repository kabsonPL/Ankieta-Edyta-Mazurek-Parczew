import { Check, RotateCcw } from 'lucide-react';
import { SURVEY_INTRO } from '../data/surveyData';

interface SurveyThankYouProps {
  onStartAnother: () => void;
  onGoHome: () => void;
}

export function SurveyThankYou({ onStartAnother, onGoHome }: SurveyThankYouProps) {
  return (
    <section className="survey-step-enter w-full max-w-xl mx-auto">
      <div className="bg-surface border border-hairline rounded-lg px-7 py-11 sm:px-12 sm:py-14 text-center shadow-[0_1px_2px_rgba(28,25,23,0.04)]">
        <div
          className="w-12 h-12 rounded-full bg-forest-soft text-forest flex items-center justify-center mx-auto mb-6"
          aria-hidden="true"
        >
          <Check className="w-6 h-6 stroke-[2.2]" />
        </div>

        <p className="text-xs font-mono tracking-wider uppercase text-ink-muted mb-2">
          Odpowiedzi zapisane anonimowo
        </p>

        <h1
          className="font-serif text-3xl sm:text-[2.1rem] font-semibold leading-tight text-ink mb-4"
          style={{ textWrap: 'balance' }}
        >
          Dziękujemy za udział w badaniu
        </h1>

        <p className="font-serif text-[1.0625rem] leading-[1.75] text-ink-secondary mb-6">
          Państwa odpowiedzi zostały bezpiecznie zapisane bez jakichkolwiek danych osobowych
          ani identyfikatorów technicznych. Zostaną wykorzystane wyłącznie do zbiorczej
          analizy statystycznej w ramach pracy magisterskiej.
        </p>

        <div className="pt-6 border-t border-hairline text-sm text-ink-muted mb-8">
          <p className="text-ink font-medium">{SURVEY_INTRO.author}</p>
          <p>{SURVEY_INTRO.institution}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 text-sm font-semibold text-white bg-navy rounded-md hover:bg-navy-hover transition-colors whitespace-nowrap"
          >
            Powrót do strony głównej
          </button>
          <button
            type="button"
            onClick={onStartAnother}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-ink-secondary bg-stone-soft rounded-md hover:bg-stone-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Wypełnij ponownie (inna osoba)
          </button>
        </div>
      </div>
    </section>
  );
}
