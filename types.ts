export type StreamId = 'sci' | 'math' | 'tech' | 'gestion' | 'lit' | 'lang';

export interface SubjectDef {
  id: string;
  name: string;
  coef: number;
  isSport?: boolean;
}

export interface StreamDef {
  id: StreamId;
  name: string;
  color: string;
  hover: string;
  soft: string;
  border: string;
  lightTxt: string;
  darkTxt: string;
  subjects: SubjectDef[];
}

export type UnitProgressStatus = 'none' | 'progress' | 'mastered';

export interface TaskItem {
  id: string;
  title: string;
  done: boolean;
  subjectId?: string;
}

export interface ErrorEntry {
  id: string | number;
  sub: string;
  note: string;
  unitId?: string;
  resolved?: boolean;
  createdAt?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  subjectId?: string;
}

export type FsrsCardState = 'new' | 'learning' | 'review' | 'relearning';
export type FsrsRating = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface FsrsCard {
  id: string;
  subjectId?: string;
  state: FsrsCardState;
  stability: number;   // in days
  difficulty: number;  // 1..10
  reps: number;
  lapses: number;
  lastReviewAt: number | null; // epoch ms
  dueAt: number;               // epoch ms
}

export interface FsrsReviewResult {
  card: FsrsCard;
  intervalDays: number;
  retrievability: number;
}

export interface StudyPlanSubjectInput {
  subjectId: string;
  subjectName: string;
  coef: number;
  totalUnits: number;
  masteredUnits: number;
  inProgressUnits: number;
  dueCardsCount: number;
  unresolvedErrorsCount: number;
  lastStudiedDaysAgo: number;
}

export interface StudyPlanInput {
  stream: StreamId;
  daysRemaining: number;
  dailyAvailableMinutes: number;
  subjects: StudyPlanSubjectInput[];
}

export interface PlannedBlock {
  subjectId: string;
  subjectName: string;
  kind: 'fsrs_review' | 'error_fix' | 'unit_study';
  minutes: number;
  priorityScore: number;
  reason: string;
}

export interface DailyStudyPlan {
  totalAllocatedMinutes: number;
  dailyCapacityMinutes: number;
  blocks: PlannedBlock[];
  focusSummary: string;
}

export interface LegacyV8State {
  studentName?: string;
  stream?: string;
  hasStream?: boolean;
  theme?: string;
  activeTab?: string;
  pomoCount?: number;
  streak?: number;
  lastActiveDay?: string;
  unitProgress?: Record<string, string>;
  doneUnits?: Record<string, boolean>;
  tasks?: Array<{ id?: string; title?: string; text?: string; done?: boolean; subjectId?: string }>;
  solved?: Record<string, boolean>;
  grades?: Record<string, number>;
  marks?: Record<string, number>;
  optAmazigh?: boolean;
  optSport?: boolean;
  apiKey?: string;
  chat?: Array<{ role: string; text: string }>;
  customCards?: Array<Record<string, unknown>>;
  masteredCards?: Record<string, boolean>;
  cardSchedule?: Record<string, number>;
  v2Fsrs?: Record<string, Record<string, unknown>>;
  v2Errors?: Array<Record<string, unknown>>;
  v2Events?: Array<Record<string, unknown>>;
  v6StudyMins?: Record<string, number>;
  v6RealDays?: Record<string, number>;
  v7UnitTouch?: Record<string, number>;
  weeklyPlan?: Record<string, unknown>;
  examResults?: Array<Record<string, unknown>>;
}

export interface BacPathV2State {
  schemaVersion: 2;
  studentName: string;
  stream: StreamId;
  hasStream: boolean;
  theme: 'auto' | 'light' | 'dark';
  fontScale: number;
  dailyAvailableMinutes: number;
  pomoCount: number;
  streak: number;
  lastActiveDay: string;
  unitProgress: Record<string, UnitProgressStatus>;
  unitTouchAt: Record<string, number>;
  tasks: TaskItem[];
  solvedExams: Record<string, boolean>;
  grades: Record<string, number>;
  optAmazigh: boolean;
  optSport: boolean;
  fsrsCards: Record<string, FsrsCard>;
  errors: ErrorEntry[];
  events: CalendarEvent[];
  studyMinutesBySubject: Record<string, number>;
  customCards: Array<Record<string, unknown>>;
  chatHistory: Array<{ role: string; text: string }>;
  legacyApiKey: string;
  weeklyPlan: Record<string, unknown> | null;
}
