export interface EducationalArticle {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string[];
  sources: string[];
  limitations: string;
}

export const EDUCATIONAL_ARTICLES: EducationalArticle[] = [
  {
    id: 'art-beginner-routines',
    slug: 'beginner-gym-routines',
    title: 'Beginner Gym Routines: Why 2–3 Conservative Sets Beat Maxing Out',
    summary:
      'Start with compound machine, dumbbell, and cable movements at 3–4 RIR to build skill and consistency without excessive soreness.',
    body: [
      'Beginners gain strength and coordination rapidly from moderate loads and consistent technique rather than training to muscular failure.',
      'Starting Week 1 with 2 working sets per exercise lets connective tissues and recovery adapt before moving to 3 working sets.',
    ],
    sources: ['ACSM Position Stand (Ratamess et al., 2009) — DOI: 10.1249/MSS.0b013e3181915670'],
    limitations: 'General guidance for healthy adults; seek medical clearance if you have joint or cardiovascular symptoms.',
  },
  {
    id: 'art-progressive-overload',
    slug: 'how-progressive-overload-works',
    title: 'How Double Progression Works Without Forced Weekly Jumps',
    summary:
      'Earn resistance increases by hitting the top of your repetition range across all working sets with solid form and 2+ repetitions in reserve.',
    body: [
      'In an 8–12 repetition range, keep the weight steady while adding clean repetitions from session to session.',
      'Only after all working sets reach 12 controlled reps with >= 2 RIR should you consider the smallest available weight increment.',
    ],
    sources: ['ACSM (2009)', 'Zourdos et al. (2016) — DOI: 10.1519/JSC.0000000000001049'],
    limitations: 'Sleep, nutrition, and stress affect day-to-day readiness; plateaus are normal.',
  },
  {
    id: 'art-gym-machines',
    slug: 'how-to-use-gym-machines',
    title: 'How to Set Up Commercial Gym Machines Safely',
    summary:
      'Align seat height, backrest, and safety catches before loading plates or selecting stack pins.',
    body: [
      'Check pin engagement on selectorized stacks and verify safety stops on inclined leg presses before starting a set.',
      'Record your seat height and handle settings in your exercise notebook so repeat visits take seconds.',
    ],
    sources: ['ACSM Resistance Training Technique Guidance (2009)'],
    limitations: 'Machine geometry varies across manufacturers; never compare displayed stack weights between different machines.',
  },
  {
    id: 'art-occupied-machines',
    slug: 'what-to-do-when-machines-are-occupied',
    title: 'What to Do When Gym Machines Are Occupied',
    summary:
      'Reorder free-equipment exercises first, or swap to a same-movement-pattern dumbbell or cable alternative.',
    body: [
      'Instead of waiting 10 minutes or skipping your session, move to the next free exercise in your plan or swap to an equivalent movement pattern.',
      'Never copy the exact weight from a cable machine onto dumbbells—start conservatively on unfamiliar variations.',
    ],
    sources: ['ACSM (2009) — Exercise Order & Substitution Principles'],
    limitations: 'Temporary swaps preserve session momentum; return to primary movements when available for clean progression tracking.',
  },
  {
    id: 'art-track-workouts',
    slug: 'how-to-track-workouts',
    title: 'How to Track Workouts Without Overcomplicating Your Session',
    summary:
      'Log weight, repetitions, repetitions in reserve (RIR), and form confidence in under 10 seconds per set.',
    body: [
      'Tracking working sets—while keeping warm-up sets separate—gives you accurate comparable history without inflating volume or PRs.',
    ],
    sources: ['Zourdos et al. (2016) — RIR-based RPE Validation'],
    limitations: 'Novice lifters become more accurate at estimating RIR over 3–4 weeks of practice.',
  },
  {
    id: 'art-missed-sessions',
    slug: 'how-to-restart-after-missing-sessions',
    title: 'How to Restart After Missing Gym Sessions',
    summary:
      'Never double up missed workouts or skip rest days—simply resume your next scheduled session.',
    body: [
      'Trying to cram two missed workouts into one day spikes fatigue and hurts consistency. Resume at your normal pace or use a 20–30 minute Minimum/Express session.',
    ],
    sources: ['WHO 2020 Physical Activity Guidelines — DOI: 10.1136/bjsports-2020-102955'],
    limitations: 'After multi-week breaks, reduce starting loads slightly for the first 1–2 sessions.',
  },
  {
    id: 'art-cardio-order',
    slug: 'cardio-before-or-after-weights',
    title: 'Cardio Before or After Weights? A Practical Approach',
    summary:
      'Use a brief 5-minute low-intensity warm-up before lifting, then perform longer conversational cardio after resistance training.',
    body: [
      'A short 5-minute easy cycle warms joints without fatiguing your lifts. Placing 10–25 minutes of moderate cycling or treadmill walking after weights preserves lifting quality.',
    ],
    sources: ['WHO 2020 Aerobic & Muscle-Strengthening Guidelines'],
    limitations: 'Endurance-first athletes may prioritise cardio earlier in the week or on separate days.',
  },
  {
    id: 'art-consistency',
    slug: 'training-consistency',
    title: 'Building Sustainable Training Consistency',
    summary:
      'Flexible 20–75 minute workout modes and low-friction habit checklists beat all-or-nothing perfectionism.',
    body: [
      'On busy days, completing a 20-minute Minimum workout preserves your training habit far better than skipping entirely.',
    ],
    sources: ['WHO 2020 Guidelines (Every move counts)'],
    limitations: 'Individual schedules and recovery needs vary; consistency is built over months, not days.',
  },
];
