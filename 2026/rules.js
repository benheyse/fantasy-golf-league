// 2026 league rules, shown on the Rules tab. Each season has its own copy of this file
// (site/<year>/rules.js), so a new season can change its rules without touching 2026.
// No team names here: this file is public.
//
// Each section: { title, blocks: [...] }. A block is one of:
//   'text'                         a paragraph (**bold** works)
//   { heading: 'text' }            a small heading
//   { list: ['item', ['item', ['sub-item']]] }
//   { note: 'text' }               small gray text
//   { pairs: [['label', 'value']] }
//   { table: { caption, columns, rows } }   null in a row shows "Out"

// League points by finish: [place, regular, majors, playoff 1, playoff 2]
const chart = [
  ['1st', 34, 36, 68, 68], ['2nd', 32, 34, 64, 64], ['3rd', 30, 32, 60, 60],
  ['4th', 28, 29, 56, 56], ['5th', 27, 28, 54, 54], ['6th', 26, 26, 52, 52],
  ['7th', 25, 25, 50, 50], ['8th', 24, 24, 48, 48], ['9th', 23, 23, 46, 46],
  ['10th', 22, 22, 44, 44], ['11th', 21, 21, 42, 42], ['12th', 20, 20, 40, 40],
  ['13th', 19, 19, 38, null], ['14th', 18, 18, 36, null], ['15th', 17, 17, 34, null],
  ['16th', 16, 16, 32, null], ['17th', 15, 15, 30, null], ['18th', 14, 14, 28, null],
  ['19th', 13, 13, null, null], ['20th', 12, 12, null, null], ['21st', 11, 11, null, null],
  ['22nd', 10, 10, null, null], ['23rd', 9, 9, null, null], ['24th', 8, 8, null, null],
  ['25th', 7, 7, null, null], ['26th', 6, 6, null, null], ['27th', 5, 5, null, null],
  ['28th', 4, 4, null, null], ['29th', 3, 3, null, null], ['30th', 2, 2, null, null],
  ['31st', 1, 1, null, null],
];

export default [
  {
    title: 'New in 2026',
    blocks: [{ list: [
      'Zurich Classic is a bye week: no league points. Worst lineup wins $100.',
      'New withdrawal rule from Segment 2 (March 19): qualified withdrawals can use a substitute.',
      'Substitutes count for the winner and No Cut bonuses.',
      'Players knocked out of the playoffs play a Losers Bracket at each playoff event.',
      'The Tour Championship is the final event again.',
    ] }],
  },
  {
    title: 'How to play',
    blocks: [{ list: [
      'Every Monday you get an invite to a free DraftKings PGA contest. Set your lineup **before the contest locks**, or you score 0 that week.',
      'Start times move with the tour. Watch the DraftKings countdown.',
      'Majors and Signature Events count. If two PGA Tour events share a week, we use the stronger field.',
      'DraftKings is for organizing only. All money goes through Venmo.',
      'Away from a DraftKings state or abroad? Send the commissioner a screenshot of your lineup **before lock** and it is entered by hand.',
    ] }],
  },
  {
    title: 'Scoring',
    blocks: [
      'You play 30 others each week. Your DraftKings finish sets your league points: 34 for 1st, down to 1 for 31st. Majors and The Players pay more at the top (see the chart below).',
      { list: [
        '**+3** for rostering the tournament winner.',
        '**+3 No Cut bonus** when all 6 golfers play all 4 days. A withdrawal breaks it, unless you used a substitute.',
        ['**65% Rule:** the Genesis, Arnold Palmer and Memorial have a mini cut (top 50 and ties, plus anyone within 10 shots).', [
          'If more than 65% of lineups go 6/6 there, no one gets the No Cut bonus that week.',
        ]],
        'The season has 3 segments. Each one has its own standings and prizes.',
      ] },
    ],
  },
  {
    title: 'Withdrawals',
    blocks: [
      'The time of a withdrawal is when [@PGATOURComms](https://x.com/PGATourComms) posts it on X.',
      { list: [
        '**Unqualified:** announced more than 12 hours before lock and you did not change your lineup. That spot scores 0. Check your lineup Wednesday evening.',
        ['**Qualified:** any of these:', [
          'announced within 12 hours of lock',
          'after lock, before the golfer tees off',
          'after the golfer tees off and then withdraws (the Morikawa Rule)',
        ]],
        '**Floor:** a qualified withdrawal with no substitute scores 18% (cut week) or 27% (no-cut week) of the tournament winner\'s DraftKings points, rounded to the nearest 0.5.',
      ] },
      { heading: 'Using a substitute' },
      { list: [
        'Message the commissioner or the group chat. That message\'s time is the official time.',
        'The substitute\'s salary must be equal to or lower than the withdrawn golfer\'s. Leftover salary does not count.',
        'The substitute must not have teed off when you send the message.',
        'You get the substitute\'s DraftKings points, even if they are below the floor. You made the call, you live with it.',
        'Late in the day, with few golfers left, the floor may be the better choice. It\'s up to you.',
      ] },
      { note: 'Segment 1 used the earlier rule: 18% (or 27%) of the leader\'s points for a withdrawal after lock and before tee time.' },
    ],
  },
  {
    title: 'Playoffs',
    blocks: [{ list: [
      'After the regular season, the bottom 13 are out. The top 18 play a FedExCup-style playoff.',
      'The field shrinks: **18** at the St. Jude, **12** at the BMW, **7** at the Tour Championship.',
      'The St. Jude and BMW pay double league points (68 to the winner).',
      'Tour Championship score: your season league points **plus** your actual DraftKings points from that contest.',
      'Losers Bracket: players already knocked out play for $100 at each playoff event (13 at the St. Jude, 19 at the BMW, 24 at the Tour Championship).',
      'Ties: both players move on and split any prize money.',
    ] }],
  },
  {
    title: 'Payouts',
    blocks: [
      { heading: 'Final standings: $4,450' },
      { pairs: [['1st', '$1,500'], ['2nd', '$900'], ['3rd', '$700'], ['4th', '$500'], ['5th', '$350'], ['6th', '$250'], ['7th', '$250']] },
      { heading: 'Segment leaders: $1,350' },
      { pairs: [['1st', '$250'], ['2nd', '$125'], ['3rd', '$75']] },
      { note: 'Paid in each of the 3 segments.' },
      { heading: 'Contests: $1,950' },
      { pairs: [
        ['Segment 1 contests', '$350'], ['Segment 2 contests', '$500'], ['Segment 3 contests', '$500'],
        ['Playoff winners (St. Jude, BMW)', '$200'], ['Losers Bracket', '$300'], ['Zurich worst lineup', '$100'],
      ] },
    ],
  },
  {
    blocks: [{ table: {
      caption: 'League points chart',
      columns: ['Place', 'Regular', 'Majors', 'Playoff 1', 'Playoff 2'],
      rows: chart,
    } }, { note: 'Majors column: the 4 majors and The Players. Playoff 1 is the St. Jude; Playoff 2 is the BMW.' }],
  },
];
