import type { StreamDef, StreamId } from '../domain/types';

export const STREAMS_MAP: Record<StreamId, StreamDef> = {
  sci: {
    id: 'sci',
    name: 'علوم تجريبية',
    color: '#3b82f6',
    hover: '#2563eb',
    soft: 'rgba(59,130,246,0.12)',
    border: 'rgba(59,130,246,0.32)',
    lightTxt: '#2563eb',
    darkTxt: '#60a5fa',
    subjects: [
      { id: 'sciences', name: 'علوم الطبيعة والحياة', coef: 6 },
      { id: 'math', name: 'الرياضيات', coef: 5 },
      { id: 'physics', name: 'العلوم الفيزيائية', coef: 5 },
      { id: 'arabic', name: 'اللغة العربية', coef: 3 },
      { id: 'philosophy', name: 'الفلسفة', coef: 2 },
      { id: 'french', name: 'الفرنسية', coef: 2 },
      { id: 'english', name: 'الإنجليزية', coef: 2 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coef: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coef: 2 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, isSport: true }
    ]
  },
  math: {
    id: 'math',
    name: 'رياضيات',
    color: '#d97706',
    hover: '#b45309',
    soft: 'rgba(217,119,6,0.11)',
    border: 'rgba(217,119,6,0.32)',
    lightTxt: '#b45309',
    darkTxt: '#fbbf24',
    subjects: [
      { id: 'math', name: 'الرياضيات', coef: 7 },
      { id: 'physics', name: 'العلوم الفيزيائية', coef: 6 },
      { id: 'arabic', name: 'اللغة العربية', coef: 3 },
      { id: 'sciences', name: 'علوم الطبيعة والحياة', coef: 2 },
      { id: 'philosophy', name: 'الفلسفة', coef: 2 },
      { id: 'french', name: 'الفرنسية', coef: 2 },
      { id: 'english', name: 'الإنجليزية', coef: 2 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coef: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coef: 2 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, isSport: true }
    ]
  },
  tech: {
    id: 'tech',
    name: 'تقني رياضي',
    color: '#4f46e5',
    hover: '#4338ca',
    soft: 'rgba(79,70,229,0.11)',
    border: 'rgba(79,70,229,0.3)',
    lightTxt: '#4338ca',
    darkTxt: '#818cf8',
    subjects: [
      { id: 'tech', name: 'التكنولوجيا', coef: 7 },
      { id: 'math', name: 'الرياضيات', coef: 6 },
      { id: 'physics', name: 'العلوم الفيزيائية', coef: 6 },
      { id: 'arabic', name: 'اللغة العربية', coef: 2 },
      { id: 'philosophy', name: 'الفلسفة', coef: 2 },
      { id: 'french', name: 'الفرنسية', coef: 2 },
      { id: 'english', name: 'الإنجليزية', coef: 2 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coef: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coef: 2 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, isSport: true }
    ]
  },
  gestion: {
    id: 'gestion',
    name: 'تسيير واقتصاد',
    color: '#0284c7',
    hover: '#0369a1',
    soft: 'rgba(2,132,199,0.11)',
    border: 'rgba(2,132,199,0.3)',
    lightTxt: '#0369a1',
    darkTxt: '#38bdf8',
    subjects: [
      { id: 'accounting', name: 'التسيير المحاسبي', coef: 6 },
      { id: 'economics', name: 'الاقتصاد والمناجمنت', coef: 5 },
      { id: 'math', name: 'الرياضيات', coef: 5 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coef: 4 },
      { id: 'arabic', name: 'اللغة العربية', coef: 3 },
      { id: 'law', name: 'القانون', coef: 2 },
      { id: 'philosophy', name: 'الفلسفة', coef: 2 },
      { id: 'french', name: 'الفرنسية', coef: 2 },
      { id: 'english', name: 'الإنجليزية', coef: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coef: 2 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, isSport: true }
    ]
  },
  lit: {
    id: 'lit',
    name: 'آداب وفلسفة',
    color: '#7c3aed',
    hover: '#6d28d9',
    soft: 'rgba(124,58,237,0.11)',
    border: 'rgba(124,58,237,0.3)',
    lightTxt: '#6d28d9',
    darkTxt: '#a78bfa',
    subjects: [
      { id: 'arabic', name: 'اللغة العربية', coef: 6 },
      { id: 'philosophy', name: 'الفلسفة', coef: 6 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coef: 4 },
      { id: 'french', name: 'الفرنسية', coef: 3 },
      { id: 'english', name: 'الإنجليزية', coef: 3 },
      { id: 'math', name: 'الرياضيات', coef: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coef: 2 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, isSport: true }
    ]
  },
  lang: {
    id: 'lang',
    name: 'لغات أجنبية',
    color: '#e11d48',
    hover: '#be123c',
    soft: 'rgba(225,29,72,0.11)',
    border: 'rgba(225,29,72,0.3)',
    lightTxt: '#be123c',
    darkTxt: '#fb7185',
    subjects: [
      { id: 'arabic', name: 'اللغة العربية', coef: 5 },
      { id: 'french', name: 'الفرنسية', coef: 5 },
      { id: 'english', name: 'الإنجليزية', coef: 5 },
      { id: 'lang3', name: 'اللغة الثالثة', coef: 4 },
      { id: 'histgeo', name: 'التاريخ والجغرافيا', coef: 3 },
      { id: 'philosophy', name: 'الفلسفة', coef: 2 },
      { id: 'math', name: 'الرياضيات', coef: 2 },
      { id: 'islamic', name: 'العلوم الإسلامية', coef: 2 },
      { id: 'sport', name: 'التربية البدنية', coef: 1, isSport: true }
    ]
  }
};

export const STREAMS_LIST: StreamDef[] = Object.values(STREAMS_MAP);

export function isStreamId(value: unknown): value is StreamId {
  return typeof value === 'string' && value in STREAMS_MAP;
}

export function getStreamById(id: string | undefined | null): StreamDef {
  return isStreamId(id) ? STREAMS_MAP[id] : STREAMS_MAP.sci;
}

export function getTotalCoef(
  streamId: StreamId,
  options: { optSport?: boolean; optAmazigh?: boolean } = {}
): number {
  const stream = getStreamById(streamId);
  const base = stream.subjects.reduce((sum, sub) => {
    if (sub.isSport && options.optSport === false) return sum;
    return sum + sub.coef;
  }, 0);
  return base + (options.optAmazigh ? 2 : 0);
}
