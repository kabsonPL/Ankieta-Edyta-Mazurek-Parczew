export type QuestionId =
  | 'q1'
  | 'q2'
  | 'q3'
  | 'q4'
  | 'q5'
  | 'q6'
  | 'q7'
  | 'q8'
  | 'q9'
  | 'q10'
  | 'q11'
  | 'q12'
  | 'q13'
  | 'q14'
  | 'q15'
  | 'q16'
  | 'q17';

export type SectionId = 'nagrody' | 'awanse' | 'szkolenia' | 'ocena' | 'metryczka';

export type OptionTone = 'positive' | 'negative' | 'neutral' | 'accent';

export interface SurveyOption {
  value: string;
  label: string;
  code: number;
  tone: OptionTone;
}

export interface SurveySection {
  id: SectionId;
  roman: string;
  title: string;
  shortTitle: string;
  description: string;
}

export interface SurveyQuestion {
  id: QuestionId;
  number: number;
  sectionId: SectionId;
  text: string;
  shortLabel: string;
  options: SurveyOption[];
  isDemographic?: boolean;
}

export type SurveyAnswers = Partial<Record<QuestionId, string>>;

export interface StoredSurveyResponse extends Record<QuestionId, string> {
  id: string;
  schemaVersion: number;
  submittedAt: Date | null;
}

export const SCHEMA_VERSION = 1;

export const SURVEY_INTRO = {
  title: 'Kwestionariusz ankiety',
  subtitle: 'Badanie motywacji pracowników Urzędu Miejskiego w Parczewie',
  institution: 'Uniwersytet WSEI · Praca magisterska',
  author: 'Edyta Mazurek',
  salutation: 'Szanowni Państwo,',
  paragraphs: [
    'Nazywam się Edyta Mazurek i jestem studentką Administracji — Zarządzanie i Prawo w administracji publicznej na Uniwersytecie WSEI. W ramach przygotowywanej pracy magisterskiej prowadzę badanie naukowe dotyczące oceny systemu motywacji oraz czynników wpływających na zaangażowanie pracowników Urzędu Miejskiego w Parczewie.',
    'Zwracam się z uprzejmą prośbą o wypełnienie poniższego kwestionariusza ankiety. Państwa wiedza oraz doświadczenie zawodowe stanowią niezwykle cenne źródło informacji, niezbędne do rzetelnego opracowania tematu.',
    'Badanie jest całkowicie anonimowe i poufne, a uzyskane wyniki zostaną poddane wyłącznie zbiorczej analizie statystycznej i wykorzystane tylko do celów naukowych. Wypełnienie ankiety zajmie około 5 minut.',
  ],
  closing: 'Z góry serdecznie dziękuję za poświęcony czas i życzliwość.',
  instruction:
    'Proszę o udzielenie szczerych odpowiedzi na stawiane w kwestionariuszu pytania. Proszę o uważne czytanie zamieszczonych niżej pytań i zaznaczenie jednej, wybranej odpowiedzi.',
};

export const SURVEY_SECTIONS: SurveySection[] = [
  {
    id: 'nagrody',
    roman: 'I',
    title: 'System nagród i wynagrodzenia',
    shortTitle: 'Nagrody',
    description: 'Pytania dotyczące nagród uznaniowych, specjalnych oraz satysfakcji z wynagrodzenia.',
  },
  {
    id: 'awanse',
    roman: 'II',
    title: 'Awanse zawodowe',
    shortTitle: 'Awanse',
    description: 'Ocena możliwości i przejrzystości zasad awansowania w Urzędzie.',
  },
  {
    id: 'szkolenia',
    roman: 'III',
    title: 'Szkolenia i rozwój zawodowy',
    shortTitle: 'Szkolenia',
    description: 'Korzystanie z oferty szkoleń i ocena dotychczasowego rozwoju zawodowego.',
  },
  {
    id: 'ocena',
    roman: 'IV',
    title: 'Ogólna ocena motywacji',
    shortTitle: 'Ocena',
    description: 'Działania kierownictwa oraz najważniejszy czynnik motywujący do pracy.',
  },
  {
    id: 'metryczka',
    roman: 'V',
    title: 'Metryczka',
    shortTitle: 'Metryczka',
    description: 'Podstawowe informacje statystyczne — bez możliwości identyfikacji osoby.',
  },
];

const YES_NO_UNSURE: SurveyOption[] = [
  { value: 'tak', label: 'Tak', code: 1, tone: 'positive' },
  { value: 'nie', label: 'Nie', code: 2, tone: 'negative' },
  { value: 'trudno_powiedziec', label: 'Trudno powiedzieć', code: 3, tone: 'neutral' },
];

const POS_NEG_UNSURE: SurveyOption[] = [
  { value: 'pozytywnie', label: 'Pozytywnie', code: 1, tone: 'positive' },
  { value: 'negatywnie', label: 'Negatywnie', code: 2, tone: 'negative' },
  { value: 'trudno_powiedziec', label: 'Trudno powiedzieć', code: 3, tone: 'neutral' },
];

export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  {
    id: 'q1',
    number: 1,
    sectionId: 'nagrody',
    text: 'Czy w ubiegłym roku otrzymał Pan / otrzymała Pani nagrodę uznaniową?',
    shortLabel: 'Nagroda uznaniowa w ubiegłym roku',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q2',
    number: 2,
    sectionId: 'nagrody',
    text: 'Czy w ubiegłym roku otrzymał Pan / otrzymała Pani nagrodę specjalną?',
    shortLabel: 'Nagroda specjalna w ubiegłym roku',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q3',
    number: 3,
    sectionId: 'nagrody',
    text: 'Jak ocenia Pan / Pani system zasad przyznawania nagród uznaniowych i nagród specjalnych, funkcjonujących w Urzędzie?',
    shortLabel: 'Ocena zasad przyznawania nagród',
    options: POS_NEG_UNSURE,
  },
  {
    id: 'q4',
    number: 4,
    sectionId: 'nagrody',
    text: 'Czy jest Pan zadowolony / Pani zadowolona z wysokości swojego miesięcznego wynagrodzenia?',
    shortLabel: 'Zadowolenie z wynagrodzenia',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q5',
    number: 5,
    sectionId: 'awanse',
    text: 'Czy w ubiegłym roku otrzymał Pan / otrzymała Pani propozycję awansu?',
    shortLabel: 'Propozycja awansu w ubiegłym roku',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q6',
    number: 6,
    sectionId: 'awanse',
    text: 'Jak ocenia Pan / Pani możliwość swojego awansu w Urzędzie?',
    shortLabel: 'Ocena możliwości awansu',
    options: POS_NEG_UNSURE,
  },
  {
    id: 'q7',
    number: 7,
    sectionId: 'awanse',
    text: 'Czy w Pana / Pani opinii zasady awansowania w Urzędzie są jasne i przejrzyste?',
    shortLabel: 'Przejrzystość zasad awansowania',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q8',
    number: 8,
    sectionId: 'szkolenia',
    text: 'Czy w ubiegłym roku skorzystał Pan / skorzystała Pani z możliwości podniesienia swoich kwalifikacji i doskonalenia umiejętności zawodowych w zakresie proponowanym przez Urząd?',
    shortLabel: 'Podniesienie kwalifikacji w ubiegłym roku',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q9',
    number: 9,
    sectionId: 'szkolenia',
    text: 'Czy szkolenia wewnętrzne, zewnętrzne, dokształcania w formach pozaszkolnych oraz obowiązkowe szkolenia, wymagane przepisami prawa organizowane przez Urząd, są w Pana / Pani opinii skutecznym narzędziem rozwoju zawodowego?',
    shortLabel: 'Skuteczność szkoleń organizowanych przez Urząd',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q10',
    number: 10,
    sectionId: 'szkolenia',
    text: 'Jak ocenia Pan / Pani swój dotychczasowy rozwój zawodowy w okresie pracy w Urzędzie?',
    shortLabel: 'Ocena dotychczasowego rozwoju zawodowego',
    options: POS_NEG_UNSURE,
  },
  {
    id: 'q11',
    number: 11,
    sectionId: 'ocena',
    text: 'Czy jest Pan zadowolony / Pani zadowolona z działań kierownictwa Urzędu, podejmowanych w celu zwiększenia motywacji pracowników?',
    shortLabel: 'Zadowolenie z działań kierownictwa',
    options: YES_NO_UNSURE,
  },
  {
    id: 'q12',
    number: 12,
    sectionId: 'ocena',
    text: 'Jaki jest w Pana / Pani opinii największy czynnik motywujący pracowników Urzędu do bardziej wydajnej i efektywnej pracy?',
    shortLabel: 'Największy czynnik motywujący',
    options: [
      { value: 'nagroda_uznaniowa', label: 'Nagroda uznaniowa', code: 1, tone: 'accent' },
      { value: 'nagroda_specjalna', label: 'Nagroda specjalna', code: 2, tone: 'accent' },
      { value: 'awans', label: 'Awans', code: 3, tone: 'accent' },
      {
        value: 'kwalifikacje',
        label: 'Możliwość podniesienia kwalifikacji zawodowych',
        code: 4,
        tone: 'accent',
      },
      { value: 'zaden', label: 'Żaden z powyższych', code: 5, tone: 'neutral' },
    ],
  },
  {
    id: 'q13',
    number: 13,
    sectionId: 'ocena',
    text: 'Jak ogólnie ocenia Pan / Pani system motywacyjny, stosowany w Urzędzie?',
    shortLabel: 'Ogólna ocena systemu motywacyjnego',
    options: POS_NEG_UNSURE,
  },
  {
    id: 'q14',
    number: 14,
    sectionId: 'metryczka',
    text: 'Płeć pracownika Urzędu',
    shortLabel: 'Płeć',
    isDemographic: true,
    options: [
      { value: 'kobieta', label: 'Kobieta', code: 1, tone: 'accent' },
      { value: 'mezczyzna', label: 'Mężczyzna', code: 2, tone: 'accent' },
    ],
  },
  {
    id: 'q15',
    number: 15,
    sectionId: 'metryczka',
    text: 'Wiek pracownika Urzędu',
    shortLabel: 'Wiek',
    isDemographic: true,
    options: [
      { value: '18_30', label: 'Od 18 do 30 lat', code: 1, tone: 'accent' },
      { value: '31_40', label: 'Od 31 do 40 lat', code: 2, tone: 'accent' },
      { value: '41_50', label: 'Od 41 do 50 lat', code: 3, tone: 'accent' },
      { value: 'powyzej_50', label: 'Powyżej 50. roku życia', code: 4, tone: 'accent' },
    ],
  },
  {
    id: 'q16',
    number: 16,
    sectionId: 'metryczka',
    text: 'Wykształcenie pracownika Urzędu',
    shortLabel: 'Wykształcenie',
    isDemographic: true,
    options: [
      { value: 'wyzsze', label: 'Wyższe', code: 1, tone: 'accent' },
      { value: 'srednie', label: 'Średnie', code: 2, tone: 'accent' },
      { value: 'zawodowe', label: 'Zawodowe', code: 3, tone: 'accent' },
      { value: 'podstawowe', label: 'Podstawowe', code: 4, tone: 'accent' },
    ],
  },
  {
    id: 'q17',
    number: 17,
    sectionId: 'metryczka',
    text: 'Staż pracy w Urzędzie',
    shortLabel: 'Staż pracy',
    isDemographic: true,
    options: [
      { value: 'ponizej_1', label: 'Poniżej 1 roku', code: 1, tone: 'accent' },
      { value: 'od_1_do_10', label: 'Od 1 roku do 10 lat', code: 2, tone: 'accent' },
      { value: 'powyzej_10', label: 'Ponad 10 lat', code: 3, tone: 'accent' },
    ],
  },
];

export const QUESTION_BY_ID: Record<QuestionId, SurveyQuestion> = SURVEY_QUESTIONS.reduce(
  (acc, q) => {
    acc[q.id] = q;
    return acc;
  },
  {} as Record<QuestionId, SurveyQuestion>,
);

export const DEMOGRAPHIC_QUESTIONS = SURVEY_QUESTIONS.filter((q) => q.isDemographic);

export const ALLOWED_VALUES: Record<QuestionId, Set<string>> = SURVEY_QUESTIONS.reduce(
  (acc, q) => {
    acc[q.id] = new Set(q.options.map((o) => o.value));
    return acc;
  },
  {} as Record<QuestionId, Set<string>>,
);

export function getOptionLabel(questionId: QuestionId, value: string): string {
  const opt = QUESTION_BY_ID[questionId]?.options.find((o) => o.value === value);
  return opt ? opt.label : value;
}

export function getOptionCode(questionId: QuestionId, value: string): number | string {
  const opt = QUESTION_BY_ID[questionId]?.options.find((o) => o.value === value);
  return opt ? opt.code : '';
}

export function validateCompleteAnswers(answers: SurveyAnswers): QuestionId[] {
  const missing: QuestionId[] = [];
  for (const question of SURVEY_QUESTIONS) {
    const val = answers[question.id];
    if (!val || !ALLOWED_VALUES[question.id].has(val)) {
      missing.push(question.id);
    }
  }
  return missing;
}

export const PRIMARY_ADMIN_EMAIL = 'admin@sosw.eu';
export const AUTHOR_EMAIL = 'mazurek.edyta79@gmail.com';
export const BUILT_IN_RESEARCHER_EMAILS = [PRIMARY_ADMIN_EMAIL, AUTHOR_EMAIL];
