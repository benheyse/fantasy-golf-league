// League settings. Change this file to use the site for another league.
// The key below is the PUBLIC key. Never put the secret key here.
export default {
  leagueName: 'Fantasy Golf League',
  supabaseUrl: 'https://boalhdydumvfssqwqbmt.supabase.co',
  supabaseKey: 'sb_publishable_S82NYz9w90xmLXbk5idLzg_Oc_FcHVw',
  currentSeason: 2027, // the home page opens this season; later seasons stay out of the menu until then
  // Each season needs a folder with the same name (copy 2026/ to add one).
  // Its rules live in that folder's rules.js; without one, the Rules tab says "not posted yet".
  seasons: {
    2026: {
      notice: '', // a short message shown under the header; '' hides it
      showTitle: false, // false hides the league name under the season badge (screen readers still get it)
      // Message rows inside tables. A line goes under the last player at or above its place
      // (players tied at that place stay above it).
      profileTip: 'Tap any name to see their profile', // small tip under the first name on Standings; '' hides it
      paidLine: { place: 3, text: 'Top 3 are paid' }, // Segments; null hides it
      playoffLine: { place: 18, text: 'The following players failed to make the playoffs', show: true, // Standings; hide with show: false
        link: { text: 'Go to the playoff league', url: 'https://benheyse.github.io/2026-Golf-Playoffs/' } }, // link is optional
    },
    2027: {
      notice: '',
      showTitle: false,
      profileTip: 'Tap any name to see their profile', // hide it ('') a few weeks into the season
      paidLine: { place: 3, text: 'Top 3 are paid' },
      playoffLine: null, // set the playoff cutoff once the final member count is known
    },
  },
  // Logo badges for major winners, by event name (exactly as in the schedule). A team that
  // wins one of these events gets the logo after its name on Standings. SVGs in assets/,
  // shown in their own colours. { file, large: true } draws a taller-than-wide logo a bit bigger.
  majorBadges: {
    'The Players': 'the-players.svg',
    Masters: 'masters.svg',
    'PGA Champ': { file: 'pga-champ.svg', large: true },
    'U.S. Open': 'us-open.svg',
    'The Open': 'the-open.svg',
  },
  pastSeasons: [
    { name: 'Original 2026 site', url: 'https://benheyse.github.io/2026-golf-league/' },
  ],
};
