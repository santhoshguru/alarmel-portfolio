import tracks from './tracks.json';
import weave from './weave.json';

export const TRACKS = tracks;

// Loudness of a recording from start to finish: 120 values, 0 to 1.
export const picksFor = (track) => [...(weave[track.id]?.picks || '')].map(c => parseInt(c, 36) / 35);

const uniqueCategories = [];
for (const t of tracks) {
  if (!uniqueCategories.includes(t.category)) uniqueCategories.push(t.category);
}
export const CATEGORIES = ["All", ...uniqueCategories];
