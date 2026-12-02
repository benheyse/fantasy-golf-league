// League settings. Change this file to use the site for another league.
// The key below is the PUBLIC key. Never put the secret key here.
export default {
  leagueName: 'Fantasy Golf League',
  supabaseUrl: 'https://boalhdydumvfssqwqbmt.supabase.co',
  supabaseKey: 'sb_publishable_S82NYz9w90xmLXbk5idLzg_Oc_FcHVw',
  currentSeason: 2026,
  // Each season needs a folder with the same name (copy 2026/ to add one).
  seasons: {
    2026: {
      notice: 'Partial results: more events are still being loaded.', // '' hides it
      colors: { main: '#006747', accent: '#fce300' },
    },
  },
  pastSeasons: [
    { name: 'Original 2026 site', url: 'https://benheyse.github.io/2026-golf-league/' },
  ],
};
