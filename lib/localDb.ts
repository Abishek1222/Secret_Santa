import fs from 'fs';
import path from 'path';

interface EventRow {
  id: string;
  title: string;
  budget: string | null;
  members: string[];
  pair: { giver: string; receiver: string } | null;
  organizer_token: string;
  drawn: boolean;
  locked: boolean;
  created_at: string;
}

interface ClaimRow {
  event_id: string;
  name: string;
  token: string;
  viewed: boolean;
}

interface AssignmentRow {
  event_id: string;
  giver: string;
  receiver: string;
}

interface LocalDbData {
  events: EventRow[];
  claims: ClaimRow[];
  assignments: AssignmentRow[];
}

const DB_PATH = path.join(process.cwd(), '.local-db.json');

function readDb(): LocalDbData {
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(raw) as LocalDbData;
    }
  } catch {
    // ignore corrupt file and reset
  }
  return { events: [], claims: [], assignments: [] };
}

function writeDb(data: LocalDbData) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

type TableName = 'events' | 'claims' | 'assignments';

/** Minimal Supabase-compatible query builder backed by .local-db.json for local dev. */
class LocalQueryBuilder {
  private table: TableName;
  private filters: Array<(row: Record<string, unknown>) => boolean> = [];
  private op: 'select' | 'insert' | 'update' | 'delete' = 'select';
  private payload: unknown = null;
  private isSingle = false;
  private returnSelect = false;

  constructor(table: TableName) {
    this.table = table;
  }

  select(_cols?: string) {
    if (this.op === 'delete') {
      this.returnSelect = true;
    } else {
      this.op = 'select';
    }
    return this;
  }

  insert(rows: unknown) {
    this.op = 'insert';
    this.payload = rows;
    return this;
  }

  update(fields: Record<string, unknown>) {
    this.op = 'update';
    this.payload = fields;
    return this;
  }

  delete() {
    this.op = 'delete';
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((row) => row[col] === val);
    return this;
  }

  lt(col: string, val: string) {
    this.filters.push((row) => String(row[col] ?? '') < val);
    return this;
  }

  single() {
    this.isSingle = true;
    return this.execute();
  }

  then<TResult1 = unknown, TResult2 = never>(
    onfulfilled?: ((value: { data: unknown; error: unknown }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ) {
    return this.execute().then(onfulfilled, onrejected);
  }

  private async execute(): Promise<{ data: unknown; error: { code?: string; message: string } | null }> {
    const db = readDb();
    const rows = db[this.table] as unknown as Array<Record<string, unknown>>;

    if (this.op === 'select') {
      const matched = rows.filter((r) => this.filters.every((fn) => fn(r)));
      if (this.isSingle) {
        if (matched.length === 0) {
          return { data: null, error: { code: 'PGRST116', message: 'Not found' } };
        }
        return { data: matched[0], error: null };
      }
      return { data: matched, error: null };
    }

    if (this.op === 'insert') {
      const toInsert = (Array.isArray(this.payload) ? this.payload : [this.payload]) as Array<
        Record<string, unknown>
      >;

      for (const item of toInsert) {
        if (this.table === 'events') {
          if (!item.created_at) item.created_at = new Date().toISOString();
          if (rows.some((r) => r.id === item.id)) {
            return { data: null, error: { code: '23505', message: 'Duplicate event id' } };
          }
        } else if (this.table === 'claims') {
          if (rows.some((r) => r.event_id === item.event_id && r.name === item.name)) {
            return { data: null, error: { code: '23505', message: 'Already claimed' } };
          }
        } else if (this.table === 'assignments') {
          if (rows.some((r) => r.event_id === item.event_id && r.giver === item.giver)) {
            return { data: null, error: { code: '23505', message: 'Duplicate assignment' } };
          }
        }
        rows.push(item);
      }

      writeDb(db);
      return { data: toInsert, error: null };
    }

    if (this.op === 'update') {
      const fields = this.payload as Record<string, unknown>;
      for (const row of rows) {
        if (this.filters.every((fn) => fn(row))) {
          Object.assign(row, fields);
        }
      }
      writeDb(db);
      return { data: null, error: null };
    }

    if (this.op === 'delete') {
      const deleted: Array<Record<string, unknown>> = [];
      const kept: Array<Record<string, unknown>> = [];
      for (const row of rows) {
        if (this.filters.every((fn) => fn(row))) {
          deleted.push(row);
        } else {
          kept.push(row);
        }
      }
      db[this.table] = kept as never;

      // Cascade delete claims & assignments when events are deleted
      if (this.table === 'events' && deleted.length > 0) {
        const deletedIds = new Set(deleted.map((d) => d.id));
        db.claims = db.claims.filter((c) => !deletedIds.has(c.event_id));
        db.assignments = db.assignments.filter((a) => !deletedIds.has(a.event_id));
      }

      writeDb(db);
      return { data: this.returnSelect ? deleted : null, error: null };
    }

    return { data: null, error: null };
  }
}

export const localSupabase = {
  from(table: TableName) {
    return new LocalQueryBuilder(table);
  },
};
