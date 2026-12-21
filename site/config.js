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
      profileTip: { place: 3, text: 'Tap any name to see their profile', blue: true }, // Standings message row; null hides it
      paidLine: { place: 3, text: 'Top 3 are paid', blue: true }, // Segments; null hides it
      playoffLine: { place: 18, text: 'The following players failed to make the playoffs', show: true, blue: true, // Standings; hide with show: false
        link: { text: 'Go to the playoff league', url: 'https://benheyse.github.io/2026-Golf-Playoffs/' } }, // link is optional
    },
    2027: {
      notice: '',
      showTitle: false,
      profileTip: { place: 3, text: 'Tap any name to see their profile', blue: true }, // set to null a few weeks into the season
      paidLine: { place: 3, text: 'Top 3 are paid', blue: true },
      playoffLine: null, // set the playoff cutoff once the final member count is known
    },
  },
  // The year badge on finished seasons: 'black' (golfer in a white circle) or 'green' (the original).
  seasonBadge: 'black',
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
