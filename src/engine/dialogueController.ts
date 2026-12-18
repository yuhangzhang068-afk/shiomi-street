// 对话控制器：为 12 位街坊按作息时段与熟悉度生成动态对话树，管理对话节点推进与交付事件。
import { buildChatTree, worldNpcById } from '../core/chat';
import type { CollectibleDef } from '../core/collectibles';
import { pickChoice } from '../core/dialogue';
import type { DialogueTree, NpcDef } from '../core/dialogue';
import type { JournalEntry } from '../core/journal';
import type { GameEvent } from '../core/quests';
import type { Lang } from '../core/weather';
import { WORLD_MODEL } from '../core/worldModel';
import { closeSheet, dialogueSheetHtml, showSheet } from '../ui/sheets';

export interface DialogueHost {
  getTree(id: string): DialogueTree | undefined;
  hasCollected(id: string): boolean;
  minutes(): number;
  lang(): Lang;
  familiarity(npcId: string): number;
  bump(npcId: string): void;
  record(kind: JournalEntry['kind'], key: string, zh: string, en: string): void;
  onEvent(event: GameEvent): void;
  persist(): void;
  onClosed(): void;
  collectibles(): readonly CollectibleDef[];
}

export class DialogueController {
  private session: { npc: NpcDef; tree: DialogueTree; nodeId: string } | null = null;
  private readonly host: DialogueHost;

  constructor(host: DialogueHost) {
    this.host = host;
  }

  get active(): boolean {
    return this.session !== null;
  }

  open(npc: NpcDef): void {
    const staticTree = this.host.getTree(npc.dialogue);
    const worldNpc = worldNpcById(WORLD_MODEL, npc.id);
    const familiarity = this.host.familiarity(npc.id);
    let deliver: { label: string; labelEn?: string; target: string } | null = null;
    if (staticTree) {
      for (const node of Object.values(staticTree.nodes)) {
        const choice = node.choices.find((c) => c.event?.type === 'deliver');
        if (choice?.event) {
          const target = choice.event.target;
          const item = this.host.collectibles().find((c) => c.id === target);
          deliver = {
            label: item ? `把${item.name}交给${npc.name}` : '把找到的东西交给他',
            labelEn: item ? `Hand ${item.nameEn} to ${npc.nameEn}` : 'Hand over what you found',
            target,
          };
          break;
        }
      }
    }
    const tree = worldNpc
      ? buildChatTree({ worldNpc, minutesOfDay: this.host.minutes(), familiarity, deliver })
      : staticTree;
    if (!tree) return;
    this.session = { npc, tree, nodeId: tree.start };
    this.render();
    this.host.onEvent({ type: 'talk', target: npc.id });
    this.host.record('talk', `${npc.id}:${familiarity}`, `和${npc.name}聊了会儿天。`, `Chatted with ${npc.nameEn}.`);
    this.host.bump(npc.id);
  }

  render(): void {
    const s = this.session;
    if (!s) return;
    const node = s.tree.nodes[s.nodeId];
    if (!node) {
      this.close();
      return;
    }
    const lang = this.host.lang();
    const speaker = lang === 'en' ? s.npc.nameEn : s.npc.name;
    const choices = node.choices.map((c) => ({
      ...c,
      locked: c.event?.type === 'deliver' ? !this.host.hasCollected(c.event.target) : false,
    }));
    showSheet('dialogue', dialogueSheetHtml(node, speaker, lang, choices), lang);
  }

  choose(index: number): void {
    const s = this.session;
    if (!s) return;
    const node = s.tree.nodes[s.nodeId];
    const choice = node?.choices[index];
    if (!choice) return;
    if (choice.event?.type === 'deliver' && !this.host.hasCollected(choice.event.target)) return;
    const result = pickChoice(s.tree, s.nodeId, index);
    if (!result.valid) return;
    if (result.event) {
      this.host.onEvent(result.event);
      if (result.event.type === 'deliver') {
        const item = this.host.collectibles().find((c) => c.id === result.event!.target);
        this.host.record(
          'deliver',
          `${s.npc.id}:${result.event.target}`,
          `把${item?.name ?? '那件小东西'}交给了${s.npc.name}。`,
          `Handed ${item?.nameEn ?? 'the little thing'} to ${s.npc.nameEn}.`
        );
      }
    }
    if (result.next) {
      s.nodeId = result.next;
      this.render();
    } else this.close();
  }

  close(): void {
    this.session = null;
    this.host.onClosed();
    closeSheet();
    this.host.persist();
  }

  /** 用户通过 Esc 或关闭按钮退出对话。 */
  dismiss(): void {
    this.session = null;
  }
}
