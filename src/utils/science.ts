export interface EvidenceSource {
  id: string;
  title: string;
  authors: string;
  organisation: string;
  publicationDate: string;
  journal: string;
  doi?: string;
  url: string;
  evidenceType:
    | 'Position Stand'
    | 'Public Health Guideline'
    | 'Systematic Review & Meta-Analysis'
    | 'Randomised Controlled Trial'
    | 'Validation Study';
  populationStudied: string;
  relevantFindings: string;
  limitations: string;
  dateVerified: string;
  reviewStatus: 'Source checked';
}

export interface ScientificClaim {
  id: string;
  topic: 'progression' | 'rir' | 'cardio' | 'concurrent' | 'fat_loss' | 'adherence';
  claim: string;
  sourceIds: string[];
  evidenceStrength:
    | 'Established guidance'
    | 'Research-supported general recommendation'
    | 'Practical implementation heuristic';
  applicablePopulation: string;
  caveats: string;
  reviewDate: string;
}

export const EVIDENCE_SOURCES: EvidenceSource[] = [
  {
    id: 'src-acsm-2009',
    title: 'Progression Models in Resistance Training for Healthy Adults',
    authors: 'Ratamess NA, Alvar BA, Evetoch TK, Housh TJ, Kibler WB, Kraemer WJ, Triplett NT',
    organisation: 'American College of Sports Medicine (ACSM)',
    publicationDate: '2009-03',
    journal: 'Medicine & Science in Sports & Exercise',
    doi: '10.1249/MSS.0b013e3181915670',
    url: 'https://doi.org/10.1249/MSS.0b013e3181915670',
    evidenceType: 'Position Stand',
    populationStudied: 'Healthy novice, intermediate, and advanced adults',
    relevantFindings:
      '8–12 RM loading, multi-joint before single-joint ordering, 1–2 min rest intervals for hypertrophy, and 2–10% load increases after exceeding target reps on two sessions.',
    limitations: 'Individual recovery, sleep, and energy balance alter progression speed.',
    dateVerified: '2026-12-28',
    reviewStatus: 'Source checked',
  },
  {
    id: 'src-zourdos-2016',
    title: 'Novel Resistance Training-Specific Rating of Perceived Exertion Scale Measuring Repetitions in Reserve',
    authors: 'Zourdos MC, Klemp A, Dolan C, Quiles JM, Schau KA, Jo E, Helms E, et al.',
    organisation: 'Journal of Strength and Conditioning Research',
    publicationDate: '2016-01',
    journal: 'Journal of Strength and Conditioning Research',
    doi: '10.1519/JSC.0000000000001049',
    url: 'https://doi.org/10.1519/JSC.0000000000001049',
    evidenceType: 'Validation Study',
    populationStudied: 'Novice and experienced resistance trainees',
    relevantFindings:
      'RIR-based RPE correlates with velocity and proximity to failure, enabling autoregulated effort without mandatory failure training.',
    limitations: 'Novice lifters are less accurate estimating RIR far from failure.',
    dateVerified: '2026-12-28',
    reviewStatus: 'Source checked',
  },
  {
    id: 'src-who-2020',
    title: 'World Health Organization 2020 guidelines on physical activity and sedentary behaviour',
    authors: 'Bull FC, Al-Ansari SS, Biddle S, Borodulin K, Buman MP, Cardon G, et al.',
    organisation: 'World Health Organization',
    publicationDate: '2020-12',
    journal: 'British Journal of Sports Medicine',
    doi: '10.1136/bjsports-2020-102955',
    url: 'https://doi.org/10.1136/bjsports-2020-102955',
    evidenceType: 'Public Health Guideline',
    populationStudied: 'Adults aged 18–64 years globally',
    relevantFindings:
      'Recommends 150–300 min/week of moderate-intensity aerobic activity plus muscle-strengthening activities >= 2 days/week.',
    limitations: 'Population-level guideline; gradual progression is needed for beginners.',
    dateVerified: '2026-12-28',
    reviewStatus: 'Source checked',
  },
  {
    id: 'src-schumann-2022',
    title: 'Compatibility of Concurrent Aerobic and Strength Training for Skeletal Muscle Size and Function',
    authors: 'Schumann M, Feuerbacher JF, Sünkeler M, Freitag N, Rønnestad BR, Doma K, Lundberg TR',
    organisation: 'Sports Medicine',
    publicationDate: '2022-03',
    journal: 'Sports Medicine',
    doi: '10.1007/s40279-021-01587-7',
    url: 'https://doi.org/10.1007/s40279-021-01587-7',
    evidenceType: 'Systematic Review & Meta-Analysis',
    populationStudied: 'Untrained to trained adults',
    relevantFindings:
      'Concurrent aerobic and resistance training does not significantly impair maximal strength or whole-muscle hypertrophy compared to resistance training alone.',
    limitations: 'Explosive power (RFD) can be attenuated when high-volume running is combined.',
    dateVerified: '2026-12-28',
    reviewStatus: 'Source checked',
  },
  {
    id: 'src-lopez-2022',
    title: 'Resistance training effectiveness on body composition and body weight outcomes in individuals with overweight and obesity',
    authors: 'Lopez P, Taaffe DR, Galvão DA, Newton RU, et al.',
    organisation: 'Obesity Reviews',
    publicationDate: '2022-05',
    journal: 'Obesity Reviews',
    doi: '10.1111/obr.13428',
    url: 'https://doi.org/10.1111/obr.13428',
    evidenceType: 'Systematic Review & Meta-Analysis',
    populationStudied: 'Individuals with overweight and obesity across the lifespan',
    relevantFindings:
      'Resistance training reduces body fat and improves lean mass retention when paired with dietary management.',
    limitations: 'Dietary energy balance remains the primary driver of total scale weight change.',
    dateVerified: '2026-12-28',
    reviewStatus: 'Source checked',
  },
  {
    id: 'src-ma-2023',
    title: 'Efficacy of Habit-Formation Interventions on Physical Activity Habit Strength',
    authors: 'Ma H, Wang A, Pei R, Piao M',
    organisation: 'International Journal of Behavioral Nutrition and Physical Activity',
    publicationDate: '2023',
    journal: 'IJBNPA',
    doi: '10.1186/s12966-023-01493-3',
    url: 'https://doi.org/10.1186/s12966-023-01493-3',
    evidenceType: 'Systematic Review & Meta-Analysis',
    populationStudied: 'Adult physical activity interventions',
    relevantFindings:
      'Consistent cues, self-monitoring, and problem-solving barriers significantly increase exercise habit strength.',
    limitations: 'Habit automaticity develops over 6–12+ weeks of repetition.',
    dateVerified: '2026-12-28',
    reviewStatus: 'Source checked',
  },
];

export const SCIENTIFIC_CLAIMS: ScientificClaim[] = [
  {
    id: 'clm-double-prog',
    topic: 'progression',
    claim: 'Confirm small load increases only after hitting top target reps across working sets with controlled form and >= 2 RIR.',
    sourceIds: ['src-acsm-2009', 'src-zourdos-2016'],
    evidenceStrength: 'Research-supported general recommendation',
    applicablePopulation: 'Healthy novice and intermediate lifters',
    caveats: 'Specific machine increments and individual recovery vary; never force increases through pain.',
    reviewDate: '2026-12-28',
  },
  {
    id: 'clm-cardio-ramp',
    topic: 'cardio',
    claim: 'Gradually ramping moderate walking/cycling from 115 to 150 min/week aligns with WHO aerobic activity thresholds without abrupt overload.',
    sourceIds: ['src-who-2020', 'src-schumann-2022'],
    evidenceStrength: 'Established guidance',
    applicablePopulation: 'General adult population 18–64 years',
    caveats: 'Conversational intensity is a practical guide; machine calorie estimates are not fat-loss measurements.',
    reviewDate: '2026-12-28',
  },
  {
    id: 'clm-body-comp',
    topic: 'fat_loss',
    claim: 'Tracking both 7-day rolling weight and waist circumference alongside resistance training reflects lean-mass preservation better than scale weight alone.',
    sourceIds: ['src-lopez-2022'],
    evidenceStrength: 'Research-supported general recommendation',
    applicablePopulation: 'Adults with overweight or obesity undertaking resistance training',
    caveats: 'Does not guarantee a specific kg/cm reduction in any fixed 4-week window.',
    reviewDate: '2026-12-28',
  },
  {
    id: 'clm-habit-flex',
    topic: 'adherence',
    claim: 'Flexible session modes (Compact/Express/Minimum) and barrier logging support long-term consistency better than all-or-nothing resets.',
    sourceIds: ['src-ma-2023'],
    evidenceStrength: 'Practical implementation heuristic',
    applicablePopulation: 'New gym members building evening routines',
    caveats: 'Implementation heuristic informed by habit-formation BCT meta-analyses.',
    reviewDate: '2026-12-28',
  },
];
