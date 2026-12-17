// Cards are physical IDs. Suits never affect a comparison or create extra hints.
const NAMES = Object.freeze({
  single: '单张', pair: '对子', triple: '三张', tripleSingle: '三带一', triplePair: '三带一对',
  straight: '顺子', pairRun: '连对', plane: '飞机', planeSingle: '飞机带单', planePair: '飞机带对',
  fourSingle: '四带二', fourPair: '四带两对', bomb: '炸弹', rocket: '王炸'
})
const GROUP = [null, 'single', 'pair', 'triple', 'bomb']
const RUN = [null, 'straight', 'pairRun', 'plane']
const MIN_RUN = [0, 5, 3, 2]
const ACE = 11, LITTLE = 13, BIG = 14

export function rank(id) {
  if (!Number.isInteger(id) || id < 0 || id > 53) return -1
  return id < 52 ? id >> 2 : id - 39
}

function countCards(cards) {
  if (!Array.isArray(cards) || !cards.length || cards.length > 54) return null
  const counts = new Uint8Array(15)
  const suits = new Uint8Array(15)
  for (const id of cards) {
    const r = rank(id)
    if (r < 0) return null
    const bit = 1 << (id & 3)
    if (suits[r] & bit) return null
    suits[r] |= bit
    counts[r]++
  }
  return counts
}

const combo = (kind, value, size) => ({ kind, name: NAMES[kind], value, size })

function identify(counts, size) {
  let low = 15, high = -1, pairs = 0, triples = 0, triple = -1, quad = -1
  for (let r = 0; r <= BIG; r++) {
    const n = counts[r]
    if (!n) continue
    if (low === 15) low = r
    high = r
    if (n === 2) pairs++
    if (n === 3) { triples++; triple = r }
    if (n === 4) quad = r
  }
  if (high < 0) return null
  if (high === low) return combo(GROUP[size], high, size)
  if (size === 2 && low === LITTLE && high === BIG) return combo('rocket', BIG, size)
  if (size === 4 && triples === 1) return combo('tripleSingle', triple, size)
  if (size === 5 && triples === 1 && pairs === 1) return combo('triplePair', triple, size)
  if (size === 6 && quad >= 0) return combo('fourSingle', quad, size)
  if (size === 8 && quad >= 0 && pairs === 2) return combo('fourPair', quad, size)

  // An unadorned run takes precedence over a possible interpretation with wings.
  const span = high - low + 1
  if (high <= ACE) {
    if (size >= 5 && size === span && !pairs && !triples && quad < 0) return combo('straight', high, size)
    if (pairs >= 3 && pairs === span && size === pairs * 2) return combo('pairRun', high, size)
    if (triples >= 2 && triples === span && size === triples * 3) return combo('plane', high, size)
  }

  // Wings cannot use a body rank. Single wings may repeat, pair wings must
  // come from distinct ranks. Choose the highest eligible body if ambiguous.
  const withPairs = size % 5 === 0 && triples === size / 5 && pairs === triples
  const length = withPairs ? size / 5 : size / 4
  if (length < 2 || !Number.isInteger(length) || triples < length) return null
  let streak = 0
  for (let r = ACE; r >= 0; r--) {
    streak = counts[r] === 3 ? streak + 1 : 0
    if (streak === length) return combo(withPairs ? 'planePair' : 'planeSingle', r + length - 1, size)
  }
  return null
}

export function classify(cards) {
  const counts = countCards(cards)
  return counts ? identify(counts, cards.length) : null
}

function stronger(kind, value, size, target) {
  if (target == null) return true
  if (target.kind === 'rocket') return false
  if (kind === 'rocket') return true
  if (kind === 'bomb' && target.kind !== 'bomb') return true
  return kind === target.kind && size === target.size && value > target.value
}

function valid(play) {
  if (!play) return false
  const { kind, value, size } = play
  if (!Number.isInteger(value) || value < 0 || value > BIG || !Number.isInteger(size)) return false
  if (kind === 'rocket') return size === 2 && value === BIG
  if (kind === 'single') return size === 1
  if (value >= LITTLE) return false
  if (kind === 'pair') return size === 2
  if (kind === 'triple') return size === 3
  if (kind === 'bomb' || kind === 'tripleSingle') return size === 4
  if (kind === 'triplePair') return size === 5
  if (kind === 'fourSingle') return size === 6
  if (kind === 'fourPair') return size === 8
  if (value > ACE) return false
  const unit = kind === 'straight' ? 1 : kind === 'pairRun' ? 2 : kind === 'plane' ? 3
    : kind === 'planeSingle' ? 4 : kind === 'planePair' ? 5 : 0
  const length = size / unit
  return Number.isInteger(length) && length >= MIN_RUN[Math.min(3, unit)] && length <= value + 1
}

export function beats(play, target = null) {
  if (!valid(play) || (target != null && !valid(target))) return false
  return stronger(play.kind, play.value, play.size, target)
}

// Reward retaining a playable run in the remainder, especially for follow-ups.
function runStrength(counts) {
  let score = 0
  for (let n = 1; n <= 3; n++) {
    let length = 0
    for (let r = 0; r <= ACE; r++) {
      length = counts[r] >= n ? length + 1 : 0
      if (length === MIN_RUN[n]) score += 16
      else if (length > MIN_RUN[n]) score += 3
    }
  }
  return score
}

export function hints(hand, target = null) {
  const counts = countCards(hand)
  if (!counts || target?.kind === 'rocket' || (target != null && !valid(target))) return []

  const buckets = Array.from({ length: 15 }, () => [])
  for (const id of hand) buckets[rank(id)].push(id)
  for (const group of buckets) group.sort((a, b) => a - b)
  const used = new Uint8Array(15)
  const rest = new Uint8Array(15)
  const options = []
  const rocket = counts[LITTLE] && counts[BIG]

  function emit(kind, value, size) {
    // A plane can have several apparent bodies, or actually be a pure run.
    // Keep only the interpretation that the server will score.
    if (kind === 'planeSingle') {
      const actual = identify(used, size)
      if (actual?.kind !== kind || actual.value !== value) return
    }
    const cards = []
    let bombCost = 0, cost = target ? value * 2 : value - size * 12
    for (let r = 0; r <= BIG; r++) {
      const n = used[r]
      rest[r] = counts[r] - n
      if (!n) continue
      for (let i = 0; i < n; i++) cards.push(buckets[r][i])
      if (counts[r] === 4) {
        // Prefer a whole bomb to splitting one. Use neither if possible.
        bombCost += n < 4 ? 4 : kind === 'bomb' ? 1 : 2
      } else if (rest[r]) {
        cost += counts[r] === 3 ? 25 : 17
      }
      cost += r * n * .12
      if (r >= 12) cost += (r - 11) * 6
    }
    if (rocket && (used[LITTLE] || used[BIG])) bombCost += kind === 'rocket' ? 2 : 5
    if (size === hand.length) {
      bombCost = -1
    } else {
      cost -= runStrength(rest)
      if (identify(rest, hand.length - size)) cost -= 26
    }
    options.push({ cards, bombCost, cost })
  }

  // Pick wings by rank multiplicity only, never by suit or arbitrary card
  // subsets. Each recursion advances to the next rank, avoiding permutations.
  function wings(kind, value, size, need, unit, start) {
    if (!need) return emit(kind, value, size)
    for (let r = start; r <= BIG; r++) {
      if (used[r] || counts[r] < unit) continue
      const limit = unit === 2 ? 1 : Math.min(need, counts[r])
      for (let take = 1; take <= limit; take++) {
        used[r] = take * unit
        wings(kind, value, size, need - take, unit, r + 1)
      }
      used[r] = 0
    }
  }

  function add(kind, value, size, need = 0, unit = 1) {
    if (size > hand.length || !stronger(kind, value, size, target)) return
    if (need) wings(kind, value, size, need, unit, 0)
    else emit(kind, value, size)
  }

  for (let r = 0; r <= BIG; r++) {
    for (let n = 1; n <= counts[r]; n++) {
      used[r] = n
      add(GROUP[n], r, n)
      if (n === 3) {
        add('tripleSingle', r, 4, 1)
        add('triplePair', r, 5, 1, 2)
      }
      if (n === 4) {
        add('fourSingle', r, 6, 2)
        add('fourPair', r, 8, 2, 2)
      }
    }
    used[r] = 0
  }

  for (let n = 1; n <= 3; n++) {
    if (target && target.kind !== RUN[n] &&
      !(n === 3 && (target.kind === 'planeSingle' || target.kind === 'planePair'))) continue
    for (let lo = 0; lo <= ACE + 1 - MIN_RUN[n]; lo++) {
      for (let hi = lo; hi <= ACE && counts[hi] >= n; hi++) {
        used[hi] = n
        const length = hi - lo + 1
        if (length < MIN_RUN[n]) continue
        add(RUN[n], hi, length * n)
        if (n === 3) {
          add('planeSingle', hi, length * 4, length)
          add('planePair', hi, length * 5, length, 2)
        }
      }
      used.fill(0)
    }
  }

  if (rocket) {
    used[LITTLE] = used[BIG] = 1
    add('rocket', BIG, 2)
  }
  options.sort((a, b) => a.bombCost - b.bombCost || a.cost - b.cost)
  return options.map(option => option.cards)
}
