// 日记与熟悉度持有器：把写日记、查看店铺互动完成状态与熟悉度递增从 StreetHub 中拆出。
import { addJournalEntry, bumpFamiliarity, defaultJournal, familiarityOf } from '../core/journal';
import type { JournalData, JournalEntry } from '../core/journal';

export class JournalKeeper {
  data: JournalData;
  private readonly persistFn: () => void;

  constructor(initial: JournalData | undefined, persistFn: () => void) {
    this.data = initial ?? defaultJournal();
    this.persistFn = persistFn;
  }

  record(kind: JournalEntry['kind'], key: string, zh: string, en: string): void {
    const next = addJournalEntry(this.data, { id: `${kind}:${key}`, at: Date.now(), kind, zh, en });
    if (next === this.data) return;
    this.data = next;
    this.persistFn();
  }

  shopDone(id: string): boolean {
    return this.data.entries.some((e) => e.id === `shop:${id}`);
  }

  familiarity(npcId: string): number {
    return familiarityOf(this.data, npcId);
  }

  bump(npcId: string): void {
    this.data = bumpFamiliarity(this.data, npcId);
  }
}
