// Everything the site says lives here. Edit this file to change the words.
export type ItemId =
  | 'laptop' | 'desk' | 'sign' | 'bowl' | 'spray'
  | 'server' | 'checklist' | 'shield' | 'megaphone' | 'books' | 'cadillac'

export type Action =
  | 'idle' | 'wave' | 'work' | 'coffee' | 'yawn' | 'angry' | 'bowl' | 'spray'
  | 'steth' | 'checklist' | 'shield' | 'shout' | 'read' | 'pilates' | 'rage'

export const me = {
  name: 'Thi Chau',
  fullName: 'Chau Do Truong Thi',
  role: 'Senior QA Engineer',
  city: 'Ho Chi Minh City, Vietnam',
  email: 'cdtruongthi@gmail.com',
  linkedin: 'https://www.linkedin.com/feed/foryou/',
  summary:
    'Senior QA engineer with 10+ years of testing across health insurance, regulated messaging and digital platforms. I test UI, APIs and databases, and I like proving complex business rules against the source data.',
}

export type Job = { company: string; role: string; dates: string; about: string; points: string[] }

export const jobs: Job[] = [
  {
    company: 'CoverGo', role: 'Senior QA Engineer', dates: 'Jun 2024 – Present',
    about: 'Global insurtech platform for insurers, brokers and managing general agents.',
    points: [
      'Own QA for the health claims product used by insurers in Saudi Arabia and Central America, from QA through UAT to production.',
      'Person in charge for claims calculation and payment features: clear requirements, test coverage, accurate numbers.',
      'Test NPHIES submissions to the Saudi national health exchange using HL7 FHIR.',
      'Set up the team’s QA process for ticket testing, defect evidence and sign-off by environment.',
    ],
  },
  {
    company: 'LeapXpert', role: 'Senior QC Engineer', dates: 'Oct 2021 – Mar 2024',
    about: 'Messaging platform that makes business conversations visible and auditable.',
    points: [
      'Planned testing for each release of the sub-projects in my charge.',
      'Ran sanity and regression testing on UAT and production, managed in Zephyr.',
      'Demonstrated new features in sprint reviews and mentored new members.',
    ],
  },
  {
    company: 'Propzy', role: 'Senior QC Engineer', dates: 'Nov 2020 – Sep 2021',
    about: 'Real estate platform spanning transactions, legal and financial services.',
    points: ['Estimated test effort, planned release QA, supported UAT and production smoke testing.'],
  },
  {
    company: 'Sunrise Software Solutions', role: 'Business Analyst', dates: 'May 2019 – Oct 2020',
    about: 'Website publishing and concierge booking portal for an international client.',
    points: ['Gathered requirements from the client’s Product Owner, wrote functional specifications and prioritised the backlog.'],
  },
  {
    company: 'Sunrise Software Solutions', role: 'Senior QC Engineer', dates: '2014 – 2019',
    about: 'Software projects for on-site clients.',
    points: ['Agreed scenarios with developers before the build, then designed and ran the tests.'],
  },
  {
    company: 'Sendo.vn', role: 'QC Lead', dates: '2012 – 2013',
    about: 'Vietnamese e-commerce platform.',
    points: ['Led platform QA: planning, test case design, quality reporting and mentoring.'],
  },
  {
    company: 'LogiGear Vietnam', role: 'QC Engineer', dates: '2007 – 2012',
    about: 'Outsourced testing for international clients.',
    points: ['Designed and ran manual and automated tests, including unattended TestArchitect scripts.'],
  },
]

export type Item = {
  id: ItemId
  name: string
  action: Action
  title: string
  lead: string
  list?: { term: string; text: string }[]
  kind?: 'jobs' | 'contact' | 'bugs'
  /** A picture at the top of the panel. Visitors can open it full size. */
  image?: { src: string; width: number; height: number; alt: string }
}

export const items: Item[] = [
  {
    id: 'laptop', name: 'Laptop', action: 'work', title: 'Where I have worked', kind: 'jobs',
    lead: 'From manual scripts in 2007 to Playwright and Claude Code today.',
  },
  {
    id: 'checklist', name: 'Checklist', action: 'checklist', title: 'How I test',
    lead: 'If it is not written down, it was not tested.',
    list: [
      { term: 'Plan', text: 'Risk and impact analysis, regression scope, test data design, traceability.' },
      { term: 'Design', text: 'Boundary values, equivalence partitioning, decision tables, acceptance criteria review.' },
      { term: 'Run', text: 'Functional, integration, end-to-end, regression, smoke, sanity, exploratory and UAT.' },
      { term: 'Sign off', text: 'Failures classified by cause, evidence attached, release readiness reported.' },
    ],
  },
  {
    id: 'spray', name: 'Bug spray', action: 'spray', title: 'Anti-bug, long lasting', kind: 'bugs',
    lead: 'I investigate production defects, document evidence anyone can reproduce, confirm the fix is really there, and retest with developers and BAs.',
  },
  {
    id: 'server', name: 'Server', action: 'steth', title: 'Checking what is under the UI',
    lead: 'A screen can look healthy while the data is sick, so I listen to the API and the database too.',
    list: [
      { term: 'APIs', text: 'REST, GraphQL and Postman.' },
      { term: 'Databases', text: 'SQL on PostgreSQL and SQL Server.' },
      { term: 'Health data', text: 'JSON, HL7 FHIR and NPHIES, the Saudi e-claims exchange.' },
    ],
  },
  {
    id: 'desk', name: 'Desk', action: 'coffee', title: 'Tools on my desk',
    lead: 'Vietnamese phin coffee first. Then these.',
    list: [
      { term: 'Automation', text: 'Playwright, TypeScript, Page Object Model, TestArchitect.' },
      { term: 'Delivery', text: 'Git, GitHub Actions, CI/CD.' },
      { term: 'AI-assisted QA', text: 'Claude Code for requirements review, gap finding, Playwright scripts and defect investigation.' },
      { term: 'Teamwork', text: 'Jira, Confluence, Zephyr, Testomat.io, Figma, Agile and Scrum.' },
    ],
  },
  {
    id: 'shield', name: 'Shield', action: 'shield', title: 'Covered: insurance knowledge',
    lead: 'Health claims are what I test today, so I check why the number on the claim is what it is.',
    image: {
      src: '/thank-you.webp', width: 1600, height: 855,
      alt: 'Thank you card from the CoverGo team. Thi Chau, with CoverGo from 10 June 2024 to 19 November 2026. 257 feature tickets passed in 2026, 216 valid defects in 2026, and 5 skills left for the team: claim calculation, ex-gratia, benefit override, balance window and roving tasks. Shout-outs: “Generous with deep knowledge of benefits and the product tree, always ready to help.” “Stepped in at the last minute to verify everything for a demo.” “Laid the first brick of AI on one of our most complex features.”',
    },
    list: [
      { term: 'Claims', text: 'Adjudication, pre-authorisation, claim calculation, member balance.' },
      { term: 'Benefits', text: 'Benefit mapping, limits and sub-limits, deductibles, co-payments.' },
      { term: 'Providers', text: 'Discounts, contracts and tariffs.' },
      { term: 'Scale', text: 'Multi-currency and multi-tenant products.' },
    ],
  },
  {
    id: 'megaphone', name: 'Megaphone', action: 'shout', title: 'Anti-toxic. Anti-stress.',
    lead: 'Quality is easier in a team where people can speak up, so I speak up kindly and early.',
    list: [
      { term: 'Mentoring', text: 'I have mentored intern QAs and new members at five of the companies I have worked for.' },
      { term: 'Asking early', text: 'I raise ambiguities and contradictions with BAs before development starts.' },
      { term: 'Both sides', text: '18 months as a Business Analyst taught me what a good requirement needs.' },
    ],
  },
  {
    id: 'books', name: 'Books', action: 'read', title: 'What I studied',
    lead: 'Half marketing, half software. Useful when you test for real users.',
    list: [
      { term: 'Software', text: 'Higher Diploma in Software Engineering (HDSE), Aptech Academy.' },
      { term: 'Marketing', text: 'Bachelor in Marketing, HCM University of Finance and Marketing.' },
    ],
  },
  {
    id: 'cadillac', name: 'Pilates', action: 'pilates', title: 'Strong core, steady release',
    lead: 'Good testing and good Pilates ask for the same things.',
    list: [
      { term: 'Control', text: 'Small, precise moves. Change one thing at a time and you know what caused what.' },
      { term: 'Balance', text: 'Speed on one side, risk on the other. The plan has to hold both.' },
      { term: 'Breath', text: 'Release night is easier when nobody is holding theirs.' },
    ],
  },
  {
    id: 'bowl', name: 'Broken bowl', action: 'bowl', title: 'The broken rice bowl',
    lead: 'In Vietnam your rice bowl is your livelihood. When something breaks, I find every piece, work out why it fell, and put it back together stronger, with the repair left visible.',
  },
  {
    id: 'sign', name: 'Job sign', action: 'wave', title: 'Open to work', kind: 'contact',
    lead: 'Looking for someone who cares whether it really works? Write to me.',
  },
]

export const itemById = Object.fromEntries(items.map((i) => [i.id, i])) as Record<ItemId, Item>

/** What she says in each action. Lines rotate. */
export const lines: Record<Action, string[]> = {
  idle: [],
  wave: ['Hi, I’m Thi!', 'Click anything. Please try to break it.'],
  work: ['One more test case…', 'Reproduced it. Twice.'],
  coffee: ['Phin coffee. Slow drip, no hotfix.', 'Okay. Now I can read the spec.'],
  yawn: ['Yaaawn…', 'Regression ran all night.'],
  angry: ['“Works on my machine”?!', 'Who deployed on Friday?'],
  bowl: ['My rice bowl!', 'Root cause: gravity.', 'Fixed. Stronger than before.'],
  spray: ['Got you!', 'Won’t fix? I will.'],
  steth: ['Breathe in…', 'Hmm. Sounds like a 500.', 'Heartbeat: 200 OK.'],
  checklist: ['Happy path… check.', 'Empty, null, emoji… check.', 'February 29… check.'],
  shield: ['Blocked!', 'Covered!', 'Deductible applied. Co-pay correct.'],
  shout: ['ANTI-TOXIC!', 'ANTI-STRESS!', 'ANTI-BUG!'],
  pilates: ['Inhale…', 'Exhale… and teaser!', 'Core on. Bugs off.'],
  // At the desk, behind the laptop. The first and last lines are calm, the rest are shouted.
  rage: [
    'Quick smoke test. Five minutes.', 'DEV!! It broke AGAIN?!', '“Fixed”?! Did you even RUN it?!',
    'PM!! “Tiny change” on RELEASE day?!', 'And you, office snakes! 🐍 HISSS!', 'Toxic vipers, OUT of my sprint!',
    '@#$%&!! SMASH SMASH!', 'Okay. Bug logged. Politely.',
  ],
  read: ['Chapter one: requirements.', 'Ooh, a footnote.'],
}
