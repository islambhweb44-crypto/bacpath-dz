import { STREAMS_LIST, getStreamById } from './data/streams';
import type { BacPathV2State } from './domain/types';

interface AppProps {
  initialState: BacPathV2State;
  migrationStatus: string;
}

export function App({ initialState, migrationStatus }: AppProps) {
  const activeStream = getStreamById(initialState.stream);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '20px', maxWidth: '640px', margin: '0 auto' }}>
      <h1>مسار البكالوريا | BacPath 2.0 (Phase 1 Foundation)</h1>
      <p>الشعبة الحالية: {activeStream.name} ({activeStream.subjects.length} مواد)</p>
      <p>حالة الترحيل: {migrationStatus}</p>
      <p>عدد الشعب المدعومة: {STREAMS_LIST.length}</p>
    </main>
  );
}
