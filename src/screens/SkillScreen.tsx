import { useState, type DragEvent, type ReactNode } from 'react';
import { useGame } from '../state/gameStore';
import { getAnimal } from '../data/animals';
import { ACTION_BAR_SLOTS, MAX_RANK, RANK_COST, respecCost } from '../data/progression';
import type { AnimalDef, Attributes, SkillDef } from '../data/types';
import { checkUnlock, getAnimalSkills, getCompanionSkills } from '../engine/skills';
import { maxHealth, maxSpirit } from '../engine/formulas';
import { getPassive, pendingChoicePoints } from '../data/passives';
import { COMPANION_RANK_LEVELS, companionRankAt, TALENTS, talentOf } from '../data/companionSkills';
import { PATHS } from '../data/sharedSkills';
import { AbilityIcon } from '../components/AbilityIcon';
import { Portrait } from '../components/Portrait';
import { roleOf, TalentBars } from '../components/Talents';
import { SkillTooltip } from '../components/SkillTooltip';
import { MenuStrip } from '../components/MenuStrip';
import { Scenery } from '../components/Scenery';
import { sfx } from '../lib/sfx';

/** A skill's own rank ceiling if it set one (signature skills go to 5), else the shared default. */
const maxRankOf = (def: SkillDef) => def.maxRank ?? MAX_RANK;

const ATTRS: { key: keyof Attributes; label: string; color: string; note: string }[] = [
  { key: 'vitality', label: 'Vitality', color: '#7fbf6a', note: '+5 max Health' },
  { key: 'strength', label: 'Strength', color: '#e06b5c', note: 'Physical damage' },
  { key: 'instinct', label: 'Instinct', color: '#b28ae0', note: '+3 Spirit, healing, effects' },
  { key: 'speed', label: 'Speed', color: '#e8c15a', note: 'Turn order, crit, evasion' },
];

/** A same-column link is a straight vertical drop; a root fan-out or signature convergence link
 * (different x) bends once through the horizontal midpoint instead of cutting a diagonal. */
const linkPath = (a: { x: number; y: number }, b: { x: number; y: number }) => {
  if (a.x === b.x) return `M${a.x},${a.y} L${b.x},${b.y}`;
  const midY = b.y - a.y > 110 ? a.y + 46 : (a.y + b.y) / 2;
  return `M${a.x},${a.y} L${a.x},${midY} L${b.x},${midY} L${b.x},${b.y}`;
};

// Basic Strike is the root at the top. Four paths run straight down from it (see sharedSkills.ts),
// one ability per row, and the signature sits below them all: finishing any one path opens it.
const COLUMN_X = [41, 123, 205, 287], ROW_Y = (row: number) => 166 + row * 98;
const TREE_WIDTH = 328, TREE_HEIGHT = 618;
const TREE_POS: Record<string, { x: number; y: number }> = { basicStrike: { x: 164, y: 32 }, unique: { x: 164, y: 562 } };
const TREE_LINKS: [string, string][] = [];
PATHS.forEach((path, col) => {
  path.kinds.forEach((kind, row) => {
    TREE_POS[kind] = { x: COLUMN_X[col], y: ROW_Y(row) };
    TREE_LINKS.push([row ? path.kinds[row - 1] : 'basicStrike', kind]);
  });
  TREE_LINKS.push([path.kinds[path.kinds.length - 1], 'unique']);
});
const pathOf = (def: SkillDef) => PATHS.find((p) => p.kinds.includes(def.sharedKind!));

export function SkillScreen() {
  const save = useGame((s) => s.save);
  const unlockSkill = useGame((s) => s.unlockSkill);
  const spendAttribute = useGame((s) => s.spendAttribute);
  const setActionBarSlot = useGame((s) => s.setActionBarSlot);
  const resetSkillTree = useGame((s) => s.resetSkillTree);
  const choosePassive = useGame((s) => s.choosePassive);
  const [tab, setTab] = useState<'mahery' | 'companion'>('mahery');
  if (!save) return null;

  const animal = getAnimal(save.animalId);
  const skills = getAnimalSkills(animal);
  const m = save.mahery;
  const pendingPassive = pendingChoicePoints(save.animalId, m.skillRanks, m.passives)[0] ?? null;
  const onPickPassive = (passiveId: string) => {
    if (pendingPassive) choosePassive(pendingPassive.id, passiveId);
  };

  return (
    <div className="page camp">
      <Scenery chapter={save.story.chapter} shade={0.32} />
      <div className="abilities">
      {pendingPassive && (
        <div className="leaf passive-picker">
          <div className="ab-title">Choose a Passive Perk</div>
          <div className="muted small" style={{ marginBottom: 8 }}>
            It is always on and takes no battle slot. Pick one. Starting over is the only way to change it.
          </div>
          <div className="passive-options">
            {pendingPassive.options.map((opt) => (
              <button key={opt.id} className="passive-option" onClick={() => onPickPassive(opt.id)} data-testid={`passive-${opt.id}`}>
                <div className="sel-name">{opt.name}</div>
                <div className="muted small">{opt.flavor}</div>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="ab-tabs">
        <button className={`ab-tab ${tab === 'mahery' ? 'on' : ''}`} onClick={() => setTab('mahery')} data-testid="tab-mahery">
          Mahery
        </button>
        <button className={`ab-tab ${tab === 'companion' ? 'on' : ''}`} onClick={() => setTab('companion')} data-testid="tab-companion">
          {animal.name}
        </button>
      </div>
      {tab === 'mahery' ? (
        <AbilityTreePanel
          key="mahery"
          skills={skills}
          charName="Mahery"
          charClass={`Lvl. ${m.level} ${animal.name}-bonded`}
          level={m.level}
          abilityPoints={m.abilityPoints}
          ranks={m.skillRanks}
          actionBar={m.actionBar}
          onUnlock={unlockSkill}
          onSetBarSlot={setActionBarSlot}
          extraCharInfo={<div className="char-points"><span>Attribute Points:</span><b>{m.attributePoints}</b></div>}
          sidePanels={
            <>
              <div className="leaf ab-panel attr-panel">
                <div className="ab-title">Your Attributes</div>
                {ATTRS.map((a) => (
                  <div className="attr-line" key={a.key}>
                    <button className="attr-plus" style={{ background: a.color }} disabled={m.attributePoints <= 0} onClick={() => spendAttribute(a.key)} data-testid={`attr-${a.key}`}>+</button>
                    <span className="attr-name" style={{ color: a.color }}>{a.label}:</span>
                    <span className="attr-note muted small">{a.note}</span>
                    <span className="attr-val">{m.attributes[a.key]}</span>
                  </div>
                ))}
                <div className="muted small" style={{ marginTop: 6 }}>Health {maxHealth(m.attributes)} · Spirit {maxSpirit(m.attributes)}</div>
                {m.passives.length > 0 && (
                  <div className="muted small" style={{ marginTop: 8 }}>
                    <b>Passives:</b> {m.passives.map((id) => getPassive(id)?.name ?? id).join(', ')}
                  </div>
                )}
              </div>
              <ResetPanel
                title="Start Over"
                description="Refund every Ability and Attribute Point spent and choose again from scratch. You keep your first attack."
                cost={respecCost(m.level)}
                marks={m.marks}
                onReset={resetSkillTree}
              />
            </>
          }
        />
      ) : (
        <CompanionPage animal={animal} level={m.level} />
      )}
      </div>
      <MenuStrip current="skills" />
    </div>
  );
}

function ResetPanel({ title, description, cost, marks, onReset }: {
  title: string; description: string; cost: number; marks: number; onReset: () => string | null;
}) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const onClick = () => {
    if (!confirming) { setConfirming(true); setMessage(null); return; }
    const err = onReset();
    setConfirming(false);
    setMessage(err ?? 'Reset. Reassign from scratch.');
  };
  return (
    <div className="leaf ab-panel">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <div className="ab-title">{title}</div>
        <span className="small muted">Marks: <span className="marks-num">{marks}</span></span>
      </div>
      <div className="muted small" style={{ marginBottom: 8 }}>{description}</div>
      {confirming ? (
        <div className="stack" style={{ gap: 6 }}>
          <div className="small" style={{ color: 'var(--bad)' }}>Reset everything for {cost} Marks? This cannot be undone.</div>
          <div className="row">
            <button className="btn btn-primary" onClick={onClick} data-testid="confirm-reset-btn">Confirm Reset</button>
            <button className="btn btn-sm" onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button className="btn" disabled={marks < cost} onClick={onClick} data-testid="reset-tree-btn">
          Reset ({cost} Marks)
        </button>
      )}
      {message && <div className="hint" style={{ marginTop: 6 }}>{message}</div>}
    </div>
  );
}

/** The companion runs itself, so there is nothing to choose here: this page only shows what it can do. */
function CompanionPage({ animal, level }: { animal: AnimalDef; level: number }) {
  const rank = companionRankAt(level), next = COMPANION_RANK_LEVELS.find((l) => l > level), role = roleOf(animal);
  const moves = getCompanionSkills(animal).sort((a, b) => a.minLevel! - b.minLevel!);
  return (
    <div className="companion-page">
      <div className="leaf ab-panel companion-about">
        <Portrait art={animal.art} side="player" size={92} />
        <div className="char-name">{animal.name}</div>
        <div className="char-class">{role.name}</div>
        <p>{role.text}</p>
        <TalentBars animal={animal} />
        <p className="muted small">Your {animal.name.toLowerCase()} decides for itself in a fight. When you play as the {animal.name.toLowerCase()}, you choose its abilities.</p>
        <p className="muted small">It learns and grows as Mahery levels up.{next ? ` Its attacks, healing, buffs and debuffs get stronger at level ${next}.` : ' Its abilities are at their strongest.'}</p>
      </div>
      <div className="leaf ab-panel">
        <div className="ab-title">Its Abilities</div>
        <ul className="move-list">
          {moves.map((k) => {
            const known = level >= k.minLevel!, r = k.ranks[(known ? rank : companionRankAt(k.minLevel!)) - 1], talent = talentOf(animal, k.companionKind!);
            return (
              <li key={k.id} className={known ? '' : 'later'} data-testid={`companion-${k.companionKind}`}>
                <AbilityIcon id={k.id} size={64} dim={!known} />
                <div>
                  <b>{k.name}</b><span className={`talent-tag t-${talent}`}>{TALENTS.find((t) => t.id === talent)!.name}</span>
                  {!known && <span className="learn-at">Learned at level {k.minLevel}</span>}
                  <p>{r.summary}</p>
                  <p className="muted small">{k.flavor}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/** Mahery's tree, his points, and the abilities he carries into battle. */
function AbilityTreePanel({
  skills, charName, charClass, level, abilityPoints, ranks, actionBar,
  onUnlock: unlock, onSetBarSlot, extraCharInfo, sidePanels,
}: {
  skills: SkillDef[];
  charName: string; charClass: string; level: number; abilityPoints: number;
  ranks: Record<string, number>; actionBar: (string | null)[];
  onUnlock: (skillId: string) => string | null;
  onSetBarSlot: (slot: number, id: string | null) => void;
  extraCharInfo?: ReactNode;
  sidePanels: ReactNode;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const [poolPick, setPoolPick] = useState<string | null>(null);

  const selected = skills.find((s) => s.id === selectedId) ?? null;
  const keyOf = (def: SkillDef) => def.sharedKind ?? 'unique';
  const unlocked = skills.filter((s) => (ranks[s.id] ?? 0) > 0);
  const check = (def: SkillDef) => checkUnlock(def, ranks, level, abilityPoints, RANK_COST, skills);

  const onUnlock = (def: SkillDef) => {
    const err = unlock(def.id);
    if (err) sfx.deny(); else sfx.buff();
    const rank = (ranks[def.id] ?? 0) + 1, free = actionBar.slice(0, ACTION_BAR_SLOTS).indexOf(null);
    setMessage(err ?? (rank > 1 ? `${def.name} is now rank ${rank} of ${maxRankOf(def)}.`
      : free >= 0 ? `${def.name} learned, and carried into battle in slot ${free + 1}.`
        : `${def.name} learned. Every battle slot is taken: choose it under Known Abilities, then the slot to replace.`));
  };

  const onDrop = (e: DragEvent, slot: number) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/skill');
    setDragOver(null);
    if (id) onSetBarSlot(slot, id);
  };

  const clickSlot = (i: number) => {
    if (poolPick) { onSetBarSlot(i, poolPick); setPoolPick(null); return; }
    if (actionBar[i]) onSetBarSlot(i, null);
  };

  // action bar ring geometry
  const ringR = 78;
  const slotPos = (i: number) => {
    const a = (i / ACTION_BAR_SLOTS) * Math.PI * 2 - Math.PI / 2;
    return { left: 110 + ringR * Math.cos(a) - 26, top: 110 + ringR * Math.sin(a) - 26 };
  };

  return (
    <div className="ability-screen">
      {/* left: ability tree */}
      <div className="leaf ab-panel">
        <div className="ab-title">Ability Tree</div>
        <div className="tree-box" style={{ height: TREE_HEIGHT }}>
          <svg className="tree-links" viewBox={`0 0 ${TREE_WIDTH} ${TREE_HEIGHT}`} width={TREE_WIDTH} height={TREE_HEIGHT}>
            {TREE_LINKS.map(([a, b]) => {
              const pa = TREE_POS[a]; const pb = TREE_POS[b];
              const has = (k: string) => (ranks[skills.find((s) => keyOf(s) === k)!.id] ?? 0) > 0, lit = has(a) && has(b);
              return <path key={`${a}-${b}`} d={linkPath(pa, pb)} fill="none" className={lit ? 'lit' : ''} />;
            })}
          </svg>
          {PATHS.map((p, i) => <span key={p.id} className={`path-name p-${p.id}`} style={{ left: COLUMN_X[i] }} title={p.text}>{p.name}</span>)}
          {skills.map((def) => {
            const pos = TREE_POS[keyOf(def)];
            const rank = ranks[def.id] ?? 0;
            const c = check(def);
            return (
              <div key={def.id} className="tree-node-wrap" style={{ left: pos.x - 26, top: pos.y - 26 }}
                onMouseEnter={() => setHoverId(def.id)} onMouseLeave={() => setHoverId(null)}>
                <button
                  className={`tree-node ${rank === 0 ? 'locked' : ''} ${selectedId === def.id ? 'on' : ''} ${c.ok ? 'can' : ''}`}
                  onClick={() => { setSelectedId(def.id); setMessage(null); setHoverId(null); }}
                  draggable={rank > 0}
                  onDragStart={(e) => e.dataTransfer.setData('text/skill', def.id)}
                  data-testid={`node-${def.id}`}
                  aria-label={def.name}
                >
                  <AbilityIcon id={def.id} dim={rank === 0} />
                  {def.ownTouch && <i className="node-own" title="Different in this animal's hands">★</i>}
                  <span className="node-rank">{rank}/{maxRankOf(def)}</span>
                </button>
                <span className="node-name" aria-hidden="true">{def.name}</span>
                {hoverId === def.id && selectedId !== def.id && <SkillTooltip def={def} rank={rank} />}
              </div>
            );
          })}
        </div>
      </div>

      {/* center: character + side panels (attributes/passives or companion info, reset) */}
      <div className="ab-center">
        <div className="leaf ab-panel char-panel">
          <div className="char-name">{charName}</div>
          <div className="char-class">{charClass}</div>
          <div className="char-points"><span>Ability Points:</span><b>{abilityPoints}</b></div>
          {extraCharInfo}
          {selected ? (
            <div className="char-detail">
              <div className="sel-head">
                <AbilityIcon id={selected.id} size={62} />
                <div>
                  <div className="sel-name">{selected.name}</div>
                  <div className="muted small">{(ranks[selected.id] ?? 0) === 0 ? 'Not learned yet' : `Rank ${ranks[selected.id]} of ${maxRankOf(selected)}`}{selected.kind === 'unique' ? ' · Signature' : pathOf(selected) ? ` · ${pathOf(selected)!.name}` : ''}</div>
                </div>
              </div>
              <div className="muted small sel-flavor">{selected.flavor}</div>
              <SkillDetail def={selected} rank={ranks[selected.id] ?? 0} all={skills} closed={!check(selected).ok} />
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn btn-primary" disabled={!check(selected).ok} onClick={() => onUnlock(selected)} data-testid="unlock-btn">
                  {(ranks[selected.id] ?? 0) === 0 ? `Learn (${RANK_COST} AP)` : (ranks[selected.id] ?? 0) >= maxRankOf(selected) ? 'Max rank' : `Rank up (${RANK_COST} AP)`}
                </button>
                {!check(selected).ok && <span className="muted small">{check(selected).reason}</span>}
              </div>
              {message && <div className="hint" style={{ marginTop: 6 }}>{message}</div>}
            </div>
          ) : (
            <div className="char-tip">
              Pick an ability to see what it does and learn it. There are four ways to fight, and you can mix them:
              <ul className="path-list">{PATHS.map((p) => <li key={p.id} className={`p-${p.id}`}><b>{p.name}</b> {p.text}</li>)}</ul>
              <div className="muted small" style={{ marginTop: 8 }}>To carry an ability into battle, choose it under Known Abilities, then choose a slot. Dragging works too.</div>
            </div>
          )}
        </div>
        {sidePanels}
      </div>

      {/* right: action bar ring + ability pool */}
      <div className="leaf ab-panel">
        <div className="ab-title">Carried Into Battle</div>
        <div className="ring">
          {actionBar.slice(0, ACTION_BAR_SLOTS).map((id, i) => {
            const def = id ? skills.find((s) => s.id === id) : null;
            return (
              <div
                key={i}
                className={`ring-slot ${dragOver === i ? 'over' : ''} ${poolPick ? 'awaiting' : ''}`}
                style={slotPos(i)}
                onDragOver={(e) => { e.preventDefault(); setDragOver(i); }}
                onDragLeave={() => setDragOver(null)}
                onDrop={(e) => onDrop(e, i)}
                onClick={() => clickSlot(i)}
                title={def ? `${def.name} (click to clear)` : poolPick ? 'Click to place here' : `Slot ${i + 1}`}
                data-testid={`bar-slot-${i}`}
              >
                {def ? <AbilityIcon id={def.id} size={50} /> : <span className="ring-n">{i + 1}</span>}
              </div>
            );
          })}
          <div className="ring-center muted small">{actionBar.filter(Boolean).length}/{ACTION_BAR_SLOTS}</div>
        </div>
        <div className="ab-title">Known Abilities</div>
        <div className="pool">
          {unlocked.length === 0 && <div className="muted small">Learn an ability to see it here.</div>}
          {unlocked.map((def) => (
            <div
              key={def.id}
              className={`pool-item ${poolPick === def.id ? 'on' : ''} ${actionBar.includes(def.id) ? 'equipped' : ''}`}
              draggable
              onDragStart={(e) => e.dataTransfer.setData('text/skill', def.id)}
              onClick={() => setPoolPick(poolPick === def.id ? null : def.id)}
              title={actionBar.includes(def.id) ? `${def.name} is on the bar` : `Drag ${def.name} to a slot, or click then pick a slot`}
              data-testid={`pool-${def.id}`}
            >
              <AbilityIcon id={def.id} size={36} />
              <span className="pool-name">{def.name}</span>
              <span className="pool-rank muted small">{ranks[def.id]}/{maxRankOf(def)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SkillDetail({ def, rank, all, closed }: { def: SkillDef; rank: number; all: SkillDef[]; closed: boolean }) {
  const current = rank > 0 ? def.ranks[rank - 1] : null;
  const next = rank < maxRankOf(def) ? def.ranks[rank] : null;
  const nameOf = (id: string) => all.find((s) => s.id === id)?.name ?? id;
  return (
    <div className="small stack" style={{ gap: 4 }}>
      {def.ownTouch && <div className="own-touch"><b>Only yours.</b> {def.ownTouch}</div>}
      {current && <div><b>Now:</b> {current.summary} <span className="muted">({current.spiritCost} Spirit{current.cooldown ? `, ${current.cooldown} turn cooldown` : ''}{current.impact ? `, ${current.impact} Impact` : ''})</span></div>}
      {next && <div className={current ? 'muted' : ''}><b>{current ? 'Next rank' : 'Rank 1'}:</b> {next.summary} <span className="muted">({next.spiritCost} Spirit{next.cooldown ? `, ${next.cooldown} turn cooldown` : ''}{next.impact ? `, ${next.impact} Impact` : ''})</span></div>}
      {closed && rank === 0 && def.requires && <div className="muted">Needs {def.requires.map((r) => nameOf(r.skillId)).join(def.requiresAny ? ' or ' : ' and ')} first</div>}
      {closed && rank === 0 && def.minLevel && <div className="muted">Needs level {def.minLevel}</div>}
    </div>
  );
}
