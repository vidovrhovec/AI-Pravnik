// In-memory DB shim for tests. Implements a small subset of Dexie's API used in unit tests.

import type {
  AIPravnikDB,
  Uporabnik,
  Zakon,
  Posvetovanje,
  Sporočilo,
  Referenca,
  CacheEntry,
  SearchIndex,
  AnalyticsEvent,
  SyncMetadata,
  Document,
  ProviderConfiguration,
} from "../../shared/types/database";

type TableItem = Record<string, any>;

function createTable<T extends TableItem>(options?: { autoInc?: boolean; key?: string }) {
  const autoInc = options?.autoInc ?? true;
  const key = options?.key ?? "id";
  const items: T[] = [];
  let seq = 1;

  const table = {
    _items: items,

    async add(obj: any) {
      const copy = { ...obj };
      if (autoInc) {
        copy[key] = seq++;
      }
      items.push(copy);
      return copy[key];
    },

    async bulkAdd(arr: any[]) {
      const ret: any[] = [];
      for (const o of arr) {
        // eslint-disable-next-line no-await-in-loop
        ret.push(await table.add(o));
      }
      return ret;
    },

    async clear() {
      items.length = 0;
      seq = 1;
    },

    async toArray() {
      return items.slice();
    },

    async count() {
      return items.length;
    },

    async get(id: any) {
      return items.find((it) => it[key] === id);
    },

    async delete(id: any) {
      const idx = items.findIndex((it) => it[key] === id);
      if (idx >= 0) items.splice(idx, 1);
    },

    async update(id: any, patch: Partial<T>) {
      const it = items.find((it2) => it2[key] === id);
      if (!it) return 0;
      // Support dotted keys like 'nastavitve.temna_tema'
      for (const k of Object.keys(patch)) {
        if (k.includes(".")) {
          const parts = k.split(".");
          let cur: any = it;
          for (let i = 0; i < parts.length - 1; i++) {
            const p = parts[i];
            if (cur[p] === undefined) cur[p] = {};
            cur = cur[p];
          }
          cur[parts[parts.length - 1]] = (patch as any)[k];
        } else {
          (it as any)[k] = (patch as any)[k];
        }
      }
      return 1;
    },

    where(field: string) {
      return {
        equals(value: any) {
          const filtered = () => items.filter((it) => it[field] === value);
          return {
            toArray: async () => filtered(),
            delete: async () => {
              let i = 0;
              while (i < items.length) {
                if (items[i][field] === value) items.splice(i, 1);
                else i++;
              }
            },
            first: async () => filtered()[0],
            count: async () => filtered().length,
            modify: async (patch: Partial<T>) => {
              const f = filtered();
              for (const it of f) {
                for (const k of Object.keys(patch)) {
                  if (k.includes(".")) {
                    const parts = k.split(".");
                    let cur: any = it;
                    for (let i = 0; i < parts.length - 1; i++) {
                      const p = parts[i];
                      if (cur[p] === undefined) cur[p] = {};
                      cur = cur[p];
                    }
                    cur[parts[parts.length - 1]] = (patch as any)[k];
                  } else {
                    (it as any)[k] = (patch as any)[k];
                  }
                }
              }
            },
            reverse: () => ({
              sortBy: async (field: string) => {
                return filtered()
                  .slice()
                  .sort((a, b) => new Date((b as any)[field]).getTime() - new Date((a as any)[field]).getTime());
              },
            }),
            sortBy: async (field: string) => filtered().slice().sort((a, b) => {
              const av = (a as any)[field];
              const bv = (b as any)[field];
              if (av == null && bv == null) return 0;
              if (av == null) return -1;
              if (bv == null) return 1;
              if (av > bv) return 1;
              if (av < bv) return -1;
              return 0;
            }),
          };
        },
        equalsIgnoreCase(value: any) {
          return {
            toArray: async () => items.filter((it) => String(it[field]).toLowerCase() === String(value).toLowerCase()),
          };
        },
      };
    },

    filter(fn: (item: T) => boolean) {
      return {
        toArray: async () => items.filter(fn),
        delete: async () => {
          let i = 0;
          while (i < items.length) {
            if (fn(items[i])) items.splice(i, 1);
            else i++;
          }
        },
      };
    },

    reverse() {
      return {
        sortBy: async (field: string) => {
          return items
            .slice()
            .sort((a, b) => new Date((b as any)[field]).getTime() - new Date((a as any)[field]).getTime());
        },
      };
    },

    toCollection() {
      return {
        first: async () => (items.length > 0 ? items[0] : undefined),
      };
    },
  };

  return table;
}

export function createInMemoryDB(): AIPravnikDB {
  const uporabniki = createTable<Uporabnik>({ autoInc: true });
  const zakoni = createTable<Zakon>({ autoInc: true });
  const posvetovanja = createTable<Posvetovanje>({ autoInc: true });
  const sporocila = createTable<Sporočilo>({ autoInc: false, key: "id" });
  const reference = createTable<Referenca>({ autoInc: false, key: "id" });
  const cache = createTable<CacheEntry>({ autoInc: true });
  const searchIndex = createTable<SearchIndex>({ autoInc: true });
  const analytics = createTable<AnalyticsEvent>({ autoInc: true });
  const sync = createTable<SyncMetadata>({ autoInc: true });
  const dokumenti = createTable<Document>({ autoInc: true });
  const providerConfigs = createTable<ProviderConfiguration>({ autoInc: false, key: "provider" });

  async function transaction(mode: string, ...tables: any[]) {
    const callback = tables.pop();
    const tableObjs = tables;
    const backups = tableObjs.map((t) => t._items.slice());
    try {
      return await callback();
    } catch (e) {
      // rollback
      for (let i = 0; i < tableObjs.length; i++) {
        tableObjs[i]._items.splice(0, tableObjs[i]._items.length, ...backups[i]);
      }
      throw e;
    }
  }

  return {
    uporabniki,
    zakoni,
    posvetovanja,
    sporocila,
    reference,
    cache,
    searchIndex,
    analytics,
    sync,
    dokumenti,
    providerConfigs,
    // minimal runtime properties used by code
    verno: 1,
    transaction: async (mode: string, ...args: any[]) => {
      // last arg is callback
      const cb = args.pop();
      const tables = args;
      return transaction(mode, ...tables, cb);
    },
    // helper close/delete methods
    close: () => {},
    delete: async function () {
      // clear all
      await uporabniki.clear();
      await zakoni.clear();
      await posvetovanja.clear();
      await sporocila.clear();
      await reference.clear();
      await cache.clear();
      await searchIndex.clear();
      await analytics.clear();
      await sync.clear();
      await dokumenti.clear();
    },
  } as unknown as AIPravnikDB;
}
