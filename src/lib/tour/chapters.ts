export const chapters = [
  {
    id: 'jobs', links: ['jobs'], optionTarget: 'throw', artTarget: 'throw',
    name: 'Jobs', icon: 'send', title: ['Keep track of', 'where you apply.'],
    text: 'Seek and Keep is a private job tracker. See what you sent with each application and when to follow up.',
    next: 'How it works', option: 'Throw a plane', symbol: 'send', action: 'Throw a paper plane',
    description: 'A paper plane disappears into a dark sky. A copy lands in the tracker.',
  },
  {
    id: 'listings', links: ['applications', 'listings'], optionTarget: 'listing', artTarget: 'listing',
    name: 'Listings', icon: 'book', title: ['Job postings', 'expire.'],
    text: 'A bookmark only saves the link. Paste the job description into your tracker so you can read it later.',
    next: 'Continue', option: 'View job', symbol: 'book', action: 'View job description in the demo',
    description: 'A job description sits on a desk under a reading lamp.',
  },
  {
    id: 'files', links: ['documents', 'files'], optionTarget: 'resume', artTarget: 'letter',
    name: 'Files', icon: 'file', title: ['Which résumé', 'did I send?'],
    text: 'Open the job to see the exact résumé and cover letter you attached when you applied.',
    next: 'Continue', option: 'About résumés', symbol: 'file', action: 'About cover letters',
    description: 'A folded paper plane rests on a résumé and cover letter.',
  },
  {
    id: 'follow-up', links: ['follow-ups', 'follow-up'], optionTarget: 'plan', artTarget: 'plan',
    name: 'Follow-up', icon: 'timer', title: ['It’s easy to miss', 'a follow-up.'],
    text: 'Set a date and add a note about who you spoke with and what you discussed.',
    next: 'Continue', option: 'Add a note', symbol: 'timer', action: 'Set a follow-up and add a conversation note',
    description: 'A clock marks a follow-up in the tracker. Birds pass a lit window.',
  },
  {
    id: 'progress', links: ['progress'], optionTarget: 'signup', artTarget: 'replay',
    name: 'Progress', icon: 'sun', title: ['Where did I', 'leave off?'],
    text: 'Check how many applications you’ve sent. Filter by stage to see who you’re interviewing with.',
    next: 'View progress', option: 'Sign up', symbol: 'arrow', action: 'Replay the sunrise',
    description: 'Three paper planes over the city at sunrise. Each opens an application in the demo.',
  },
] as const
