import fs from 'fs';
import path from 'path';
import { DatabaseState } from '../types/domain.js';
import { createInitialSeedState } from './seed.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'store.json');

class StoreManager {
  private state: DatabaseState;
  private writeLock: Promise<void> = Promise.resolve();

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        this.state = JSON.parse(raw) as DatabaseState;
      } catch {
        this.state = createInitialSeedState();
        this.persistSync();
      }
    } else {
      this.state = createInitialSeedState();
      this.persistSync();
    }
  }

  private persistSync(): void {
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.state, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  }

  public getSnapshot(): DatabaseState {
    return this.state;
  }

  public async mutate<T>(fn: (draft: DatabaseState) => T | Promise<T>): Promise<T> {
    const run = async () => {
      const result = await fn(this.state);
      this.persistSync();
      return result;
    };
    const next = this.writeLock.then(run, run);
    this.writeLock = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }
}

export const db = new StoreManager();
