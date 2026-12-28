/** how tall each animal stands beside a man of 1 */
export const TALL: Record<string, number> = { bear: 0.98, moose: 1.4, boar: 0.62, wolf: 0.68, elk: 1.34, mountainLion: 0.62, bobcat: 0.46, buffalo: 1.12, eagle: 0.52, platypus: 0.3, falcon: 0.42 };
export const beastTall = (id: string) => TALL[id] ?? 0.7;
