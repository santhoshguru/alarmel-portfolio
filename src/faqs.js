import { TRACKS } from './data.jsx';

// Shown on the page, and copied into the page's FAQ data by scripts/prerender.mjs.
const count = (...categories) => TRACKS.filter(t => categories.includes(t.category)).length;

export const FAQS = [
  {
    q: 'What languages do you record in?',
    a: "Tamil — across literary, commercial, documentary, children's, character and devotional registers. Direction and correspondence can be in English or Tamil.",
  },
  {
    q: 'What can I listen to before I commission?',
    a: `There are ${TRACKS.length} recordings on this page, including ${count('Tamil Story')} Tamil stories, ${count('Audiobook (Kids)', 'Audiobook (Adult)')} audiobook samples, ${count('Advertisement')} commercials and ${count('Classical / Literary', 'Devotional')} classical and devotional pieces. All of them play in full, without signing up.`,
  },
  {
    q: 'Do you take remote voiceover work?',
    a: 'Yes. I record from a treated home studio in Chennai and deliver broadcast-quality WAV or MP3 files — typically within two working days for short projects. Remote sessions across time zones by arrangement.',
  },
  {
    q: 'What kinds of projects do you take on?',
    a: "Tamil audiobooks, children's stories, audio drama, documentary narration, commercial spots, corporate films, IVR, devotional recitation, and dubbing for short-form and long-form media.",
  },
  {
    q: 'What tones and characters can you voice?',
    a: "Children's stories: gentle, warm and playful. Literary work: considered, lyrical and precise. Commercials: bright, inviting and grounded. Documentaries: observational, slow and reflective. Characters: grandmothers, neighbours, market sellers and temple priestesses. Devotional: Thiruppavai and bhajan cadence.",
  },
  {
    q: 'Do you narrate long-form audiobooks?',
    a: 'Yes. Full-length Tamil fiction and non-fiction, with distinct character voices, careful pacing, and clean, broadcast-ready takes. Prior titles are available on Storytel India and Audible.',
  },
  {
    q: 'Are Alarmel Mangai and Alamelu Mangai the same person?',
    a: 'Yes. I am Alarmel Mangai here and on Instagram, and Alamelu Mangai on LinkedIn.',
  },
  {
    q: 'Where are you based?',
    a: 'Chennai, Tamil Nadu, India. Remote clients worldwide by arrangement.',
  },
  {
    q: 'How do I commission a voiceover or request a demo?',
    a: 'Email the brief — length, register, deadline, and any reference voices — via the contact details on this site. Most enquiries receive a reply within two working days.',
  },
];
