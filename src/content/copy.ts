// Every word of first-person copy on the home, /resume and /verified pages. The /coo story lives in
// coo.ts and the resume itself in resume.md. Keep it here, and keep it plain data (strings only), so
// `node scripts/copy-text.ts` can hand all of it to the voice gate.
// Project claims live in projects.ts and stat labels come from the live stats file.

export const copy = {
  meta: {
    title: 'Brennan Neilson, AI engineer who ships',
    description:
      "I'm an AI and full-stack engineer in Utah. I build AI agents that do real work, and every project on this site is tested in a real browser every night.",
  },
  nav: {
    skip: 'Skip to content',
    label: 'Main',
    work: 'Work',
    coo: 'COO',
    resume: 'Resume',
    verified: 'Verified',
    contact: 'Contact',
  },
  hero: {
    role: 'AI / full-stack engineer · 10 years · Utah',
    headline: 'AI engineer who ships',
    lede: [
      "Hi, I'm Brennan, and thanks so much for stopping by! I build AI agents that do real work, and I don't take their word for it.",
      'I verify their work against real system state. Every project you see below gets tested in a real browser every night, and if one fails, it comes off this page until it passes again.',
    ],
  },
  proof: {
    heading: 'Live numbers',
    productOne: 'product, verified nightly',
    productMany: 'products, verified nightly',
    lastRun: 'last run',
    updated: 'updated',
    source: 'Source:',
    productsSource: 'Playwright tests in GitHub Actions.',
    productsLink: 'See every result',
  },
  coo: {
    label: 'The COO',
    heading: 'I built an AI COO that takes an order for a website all the way to a verified live site.',
    body: "It's a team of AI agents I designed and run on my own time. They plan the work, build it, verify it, and take it live.",
    stepsLabel: 'How an order moves through the COO',
    steps: ['order', 'plan', 'build', 'verify', 'live'],
    quote: 'Agents are unreliable narrators of their own success, so I verify against real system state.',
    cta: 'Read the case study',
  },
  work: {
    label: 'Work',
    heading: 'Live projects, tested every night',
    intro:
      'Each card makes one claim, and a browser test checks that claim on the live site every night. The verified mark on each card links to the run that tested it, so you can see exactly how it went!',
    verified: 'verified',
    viewRun: 'view the test run',
    visit: 'Visit',
    unavailable: 'Verification is temporarily unavailable.',
    unavailableMore: 'The cards will be back as soon as the latest results load!',
    empty: 'No project has a fresh pass right now, so there are no cards to show.',
    emptyLink: 'See every result on the verified page',
  },
  openSource: {
    label: 'Open source',
    body: "agent-reaper is a small MIT-licensed package I released on GitHub. It came out of my COO, and it supervises headless agent processes and kills the whole process tree on timeout. You're very welcome to read the code!",
    link: 'View it on GitHub',
  },
  experience: {
    label: 'Experience',
    heading: "Where I've worked",
    body: 'This is the short version, and the full resume has all the details. You can grab it as a PDF too!',
    reviewed: 'From my resume, reviewed',
    fullResume: 'Read the full resume',
    pdf: 'Download the PDF',
  },
  contact: {
    label: 'Contact',
    heading: "I'd really love to hear from you!",
    body: 'Email is the best way to reach me, and you can find me on GitHub and LinkedIn too!',
    email: 'Email',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    studio: "Need a website? Brennan Builds is my web studio, and I'd love to help!",
    studioLink: 'Work with me',
    studioName: 'Brennan Builds',
  },
  footer: {
    source: "This site's code and its nightly tests are public on GitHub, so you can check my work too!",
    sourceLink: 'Read the source',
    verifiedLink: 'Latest results',
  },
  resume: {
    title: 'Resume',
    description: "Brennan Neilson's resume. AI and full-stack engineer in Utah with 10 years of shipping production web apps.",
    label: 'Resume',
    contactLabel: 'Contact details',
    pdf: 'Download PDF',
    pdfNote: 'The PDF is printed from this page, and a test fails if the PDF falls behind the resume!',
    reviewed: 'Reviewed',
    refreshing: "My resume is being refreshed, and it'll be back here soon!",
  },
  verified: {
    title: 'Verified',
    description: 'Every project claim on brennanneilson.com, and how it did on its latest browser test.',
    label: 'Verified',
    heading: 'Every tested claim and how it did on its latest run',
    lede: [
      'Every night, a browser test walks through each claim below. It checks each one at desktop size and at phone size, and a claim only passes if it really works at both!',
      'When a claim fails, or its last pass is more than 48 hours old, its card comes off the home page. It comes back as soon as it passes again! Failures stay listed here so you can see them too. Thanks so much for checking my work, I really appreciate you taking the time!',
    ],
    of: 'of',
    passing: 'passing',
    latestRun: 'Latest run',
    viewLatestRun: 'View the run on GitHub',
    listLabel: 'Claims',
    lastRun: 'Last run',
    viewRun: 'View run',
    status: {
      pass: 'passing',
      fail: 'failing',
      stale: 'stale',
      missing: 'not run yet',
    },
    staleNote:
      'Stale means the last pass is more than 48 hours old, or it tested an older wording of the claim. Either way, it needs a fresh pass!',
    siteName: 'brennanneilson.com',
    unavailable: 'Verification is temporarily unavailable.',
    unavailableMore: 'The results will show up here as soon as they load!',
  },
};
