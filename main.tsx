import { render } from 'preact';
import { App } from './App';
import { migrateFromLegacyV8 } from './storage/migration';
import { BacPathStore } from './storage/store';

const migration = migrateFromLegacyV8(window.localStorage);
const store = new BacPathStore(window.localStorage, migration.state);

const rootEl = document.getElementById('app');
if (rootEl) {
  render(<App initialState={store.getState()} migrationStatus={migration.status} />, rootEl);
}
