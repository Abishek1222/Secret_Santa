/**
 * Draw algorithm using crypto.getRandomValues for secure randomness.
 * No Math.random() used anywhere.
 */

/** Uniform random integer in [0, max) using rejection sampling */
function randomInt(max: number): number {
  if (max <= 0) throw new Error('max must be positive');
  if (max === 1) return 0;

  const array = new Uint32Array(1);
  const limit = 2 ** 32 - ((2 ** 32) % max);

  let value: number;
  do {
    crypto.getRandomValues(array);
    value = array[0];
  } while (value >= limit);

  return value % max;
}

/** Fisher-Yates shuffle using crypto.getRandomValues */
function shuffle<T>(arr: T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface DrawResult {
  giver: string;
  receiver: string;
}

export interface PinnedPair {
  giver: string;
  receiver: string;
}

/**
 * Run the Secret Santa draw.
 * 
 * Algorithm:
 * 1. If a pinned pair exists, fix that assignment.
 * 2. For the remaining members, run Fisher-Yates shuffle.
 * 3. Pair givers[i] with receivers[i].
 * 4. Reject if any giver == their receiver (derangement check).
 * 5. Retry up to 5000 times.
 * 6. Validate the final result.
 */
export function runDraw(members: string[], pinnedPair?: PinnedPair): DrawResult[] {
  if (members.length < 2) {
    throw new Error('Need at least 2 members');
  }

  const MAX_RETRIES = 5000;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const result: DrawResult[] = [];

    if (pinnedPair) {
      // Add the pinned pair
      result.push({ giver: pinnedPair.giver, receiver: pinnedPair.receiver });

      // Remaining members (exclude pinned giver and receiver)
      const remainingGivers = members.filter((m) => m !== pinnedPair.giver);
      const remainingReceivers = members.filter((m) => m !== pinnedPair.receiver);

      if (remainingGivers.length !== remainingReceivers.length) {
        throw new Error('Remaining givers/receivers mismatch after pinning');
      }

      if (remainingGivers.length === 0) {
        // Only 2 members: pinned pair is the only possibility
        // Validate: giver != receiver
        if (pinnedPair.giver === pinnedPair.receiver) {
          throw new Error('Pinned pair has same giver and receiver');
        }
        return result;
      }

      // Shuffle receivers, retry if any giver == receiver
      const shuffledReceivers = shuffle(remainingReceivers);
      let valid = true;
      for (let i = 0; i < remainingGivers.length; i++) {
        if (remainingGivers[i] === shuffledReceivers[i]) {
          valid = false;
          break;
        }
        result.push({ giver: remainingGivers[i], receiver: shuffledReceivers[i] });
      }

      if (valid) {
        if (validateDraw(result, members, pinnedPair)) {
          return result;
        }
      }
    } else {
      // No pinned pair: shuffle all receivers
      const givers = [...members];
      const shuffledReceivers = shuffle([...members]);

      let valid = true;
      for (let i = 0; i < givers.length; i++) {
        if (givers[i] === shuffledReceivers[i]) {
          valid = false;
          break;
        }
        result.push({ giver: givers[i], receiver: shuffledReceivers[i] });
      }

      if (valid && validateDraw(result, members, undefined)) {
        return result;
      }
    }
  }

  throw new Error(`Failed to find valid draw after ${MAX_RETRIES} attempts`);
}

/** Validate a draw result */
function validateDraw(
  result: DrawResult[],
  members: string[],
  pinnedPair?: PinnedPair
): boolean {
  if (result.length !== members.length) return false;

  const givers = result.map((r) => r.giver);
  const receivers = result.map((r) => r.receiver);

  // Every member gives exactly once
  const giverSet = new Set(givers);
  if (giverSet.size !== members.length) return false;
  for (const m of members) {
    if (!giverSet.has(m)) return false;
  }

  // Every member receives exactly once
  const receiverSet = new Set(receivers);
  if (receiverSet.size !== members.length) return false;
  for (const m of members) {
    if (!receiverSet.has(m)) return false;
  }

  // Nobody gives to themselves
  for (const r of result) {
    if (r.giver === r.receiver) return false;
  }

  // Pinned pair is honored
  if (pinnedPair) {
    const found = result.find(
      (r) => r.giver === pinnedPair.giver && r.receiver === pinnedPair.receiver
    );
    if (!found) return false;
  }

  return true;
}

/** Check if a valid draw is possible with the given members and optional pinned pair */
export function canDraw(members: string[], pinnedPair?: PinnedPair): boolean {
  if (members.length < 3) return false;
  if (new Set(members).size !== members.length) return false;

  if (pinnedPair) {
    if (pinnedPair.giver === pinnedPair.receiver) return false;
    if (!members.includes(pinnedPair.giver)) return false;
    if (!members.includes(pinnedPair.receiver)) return false;
  }

  return true;
}
