import { PanelDialog } from './PanelDialog';
import type { ModeDefinition } from '../../game/catalog';

/** What this table plays by: the headline facts, then the rule notes in full. */
export function RulesPanel({ mode, ruleVersion, ruleNotes, onClose }: {
  mode: ModeDefinition; ruleVersion: string; ruleNotes: string[]; onClose: () => void;
}) {
  return <PanelDialog title="这一桌的规则" eyebrow="规则" subtitle={`${mode.name} · ${ruleVersion}`} onClose={onClose}>
    <div className="rules-grid">
      <div className="rules-fact"><strong>{mode.players} 人</strong><span>{mode.handSize} 张基础手牌</span></div>
      {mode.features.map(feature => <div className="rules-fact" key={feature}><strong>{feature}</strong></div>)}
    </div>
    <h3 className="section-label">细则</h3>
    <ul className="rule-notes">{ruleNotes.map(rule => <li key={rule}>{rule}</li>)}</ul>
  </PanelDialog>;
}
