/** Words that follow each other, found in the two texts or in one of them only. */
export type Run = { text: string; isChanged: boolean };
export type Differences = { before: Run[]; after: Run[] };

/** A word, or the signs next to it ("Nord," is "Nord" and ","), with the spaces that follow. */
const words = (text: string) => text.match(/[\p{L}\p{M}\p{N}'’-]+\s*|[^\p{L}\p{M}\p{N}\s'’-]+\s*|\s+/gu) ?? [];

/** Memory of the comparison: beyond it (two very long texts), everything is shown as changed. */
const MAX_CELLS = 4_000_000;

/** The words that two texts share, in the same order: pairs of positions (longest common subsequence). */
function shared(before: readonly string[], after: readonly string[]): [number, number][] {
  const width = after.length + 1;
  if ((before.length + 1) * width > MAX_CELLS) return [];
  const lengths = new Uint16Array((before.length + 1) * width);
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      lengths[i * width + j] =
        before[i] === after[j] ? lengths[(i + 1) * width + j + 1] + 1 : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }
  const pairs: [number, number][] = [];
  for (let i = 0, j = 0; i < before.length && j < after.length; ) {
    if (before[i] === after[j]) pairs.push([i++, j++]);
    else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) i++;
    else j++;
  }
  return pairs;
}

const FEW_LETTERS = 6;
/** A few letters between two changes ("de la", a comma) are not what the two texts have in common. */
function withoutIslands(pairs: readonly [number, number][], before: readonly string[], after: readonly string[]) {
  const islands: [number, number][][] = [];
  for (const [i, j] of pairs) {
    const island = islands.at(-1);
    const last = island?.at(-1);
    if (last?.[0] === i - 1 && last[1] === j - 1) island?.push([i, j]);
    else islands.push([[i, j]]);
  }
  return islands
    .filter((island) => {
      const [[firstOld, firstNew], [lastOld, lastNew]] = [island[0], island[island.length - 1]];
      const isAtAnEnd = (firstOld === 0 && firstNew === 0) || (lastOld === before.length - 1 && lastNew === after.length - 1);
      return isAtAnEnd || island.reduce((sum, [i]) => sum + before[i].length, 0) > FEW_LETTERS;
    })
    .flat();
}

function toRuns(tokens: readonly string[], same: ReadonlySet<number>): Run[] {
  const runs: Run[] = [];
  tokens.forEach((text, index) => {
    const isChanged = !same.has(index);
    const last = runs.at(-1);
    if (last?.isChanged === isChanged) last.text += text;
    else runs.push({ text, isChanged });
  });
  return runs;
}

function compare(before: string, after: string): Differences {
  const [old, young] = [words(before), words(after)];
  const [oldWords, youngWords] = [old, young].map((tokens) => tokens.map((token) => token.trim()));
  const pairs = withoutIslands(shared(oldWords, youngWords), oldWords, youngWords);
  return { before: toRuns(old, new Set(pairs.map(([i]) => i))), after: toRuns(young, new Set(pairs.map(([, j]) => j))) };
}

/**
 * What changed between two texts, word by word. Two texts with the same number of lines are
 * compared line by line: a long article stays quick to compare.
 */
export function differences(before: string, after: string): Differences {
  const [old, young] = [before, after].map((text) => text.split(/(?<=\n)/));
  if (old.length !== young.length) return compare(before, after);
  const lines = old.map((line, index) => compare(line, young[index]));
  return { before: lines.flatMap((line) => line.before), after: lines.flatMap((line) => line.after) };
}

/** The same runs, line by line. */
export function linesOf(runs: readonly Run[]): Run[][] {
  const lines: Run[][] = [];
  let line: Run[] = [];
  for (const { text, isChanged } of runs) {
    const [first, ...others] = text.split("\n");
    line.push({ text: first, isChanged });
    for (const next of others) {
      lines.push(line);
      line = [{ text: next, isChanged }];
    }
  }
  return [...lines, line].map((parts) => parts.filter(({ text }) => text !== ""));
}
