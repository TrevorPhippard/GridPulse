export type AccountTier = 'Enterprise' | 'Growth' | 'Mid-Market' | 'Startup';
export type AccountStatus = 'Active' | 'Expansion' | 'At Risk' | 'Onboarding';

export interface EnterpriseAccountRow {
  id: string;
  accountCode: string;
  companyName: string;
  region: string;
  tier: AccountTier;
  status: AccountStatus;
  arr: number;
  seats: number;
  healthScore: number;
  netRetentionPct: number;
  owner: string;
  renewalQuarter: string;
  [key: string]: unknown;
}

const PREFIXES = [
  'Northstar', 'Aether', 'Vanguard', 'Cinder', 'Helios', 'Kestrel', 'Meridian',
  'Solstice', 'Boreal', 'Cobalt', 'Stratos', 'Beacon', 'Halcyon', 'Redwood',
  'Cascade', 'Summit', 'Ironwood', 'Silverline', 'Keystone', 'Harbor',
];

const SUFFIXES = [
  'Systems', 'Cloud', 'Labs', 'Dynamics', 'Logistics', 'Health', 'FinTech',
  'Analytics', 'Networks', 'Robotics', 'BioWorks', 'Energy', 'Media', 'Capital',
];

const REGIONS = ['North America', 'Europe', 'Asia-Pacific', 'Latin America'];
const TIERS: readonly AccountTier[] = ['Enterprise', 'Growth', 'Mid-Market', 'Startup'];
const STATUSES: readonly AccountStatus[] = ['Active', 'Expansion', 'At Risk', 'Onboarding'];
const OWNERS = [
  'Elena Rostova', 'Marcus Vance', 'Priya Nair', 'Devon Brooks',
  'Hannah Lindqvist', 'Kenji Takahashi', 'Sofia Alvarez', 'Liam O’Connor',
];
const QUARTERS = ['2026-Q4', '2027-Q1', '2027-Q2', '2027-Q3'];

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateEnterpriseDataset(rowCount = 50_000, seed = 20261207): EnterpriseAccountRow[] {
  const rng = createSeededRng(seed);
  const rows: EnterpriseAccountRow[] = new Array<EnterpriseAccountRow>(rowCount);

  for (let i = 0; i < rowCount; i++) {
    const seq = i + 1;
    const prefix = PREFIXES[Math.floor(rng() * PREFIXES.length)]!;
    const suffix = SUFFIXES[Math.floor(rng() * SUFFIXES.length)]!;
    const tier = TIERS[Math.floor(rng() * TIERS.length)]!;
    const status = STATUSES[Math.floor(rng() * STATUSES.length)]!;
    const region = REGIONS[Math.floor(rng() * REGIONS.length)]!;
    const owner = OWNERS[Math.floor(rng() * OWNERS.length)]!;
    const renewalQuarter = QUARTERS[Math.floor(rng() * QUARTERS.length)]!;

    const tierMultiplier =
      tier === 'Enterprise' ? 18 : tier === 'Growth' ? 7 : tier === 'Mid-Market' ? 3 : 1;

    const arr = Math.round((25_000 + rng() * 145_000) * tierMultiplier);
    const seats = Math.max(10, Math.round((20 + rng() * 280) * (tierMultiplier * 0.65)));
    const healthScore = Math.min(100, Math.max(12, Math.round(35 + rng() * 64)));
    const netRetentionPct = Math.round((78 + rng() * 56) * 10) / 10;

    rows[i] = {
      id: `ACC-${String(seq).padStart(6, '0')}`,
      accountCode: `GC-${100000 + seq}`,
      companyName: `${prefix} ${suffix} #${seq}`,
      region,
      tier,
      status,
      arr,
      seats,
      healthScore,
      netRetentionPct,
      owner,
      renewalQuarter,
    };
  }

  return rows;
}
