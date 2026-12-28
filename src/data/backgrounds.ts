/** A scene id like 'ch3.beforeBoss' or 'final.afterStage1' belongs to chapter 3 / 6. The
 * prologue and the bonding have no chapter yet. */
export function chapterForSceneId(sceneId: string | undefined): number | null {
  if (!sceneId) return null;
  const chMatch = /^ch(\d+)\./.exec(sceneId);
  if (chMatch) return Number(chMatch[1]);
  if (sceneId.startsWith('final.') || sceneId.startsWith('ending.')) return 6;
  return null;
}
