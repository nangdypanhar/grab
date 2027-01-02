/* Sample content for the prototype, and what was done with it in this browser.
   All names, numbers and PDF texts are made up. Nothing is sent anywhere.
   Every proposal has a log. Its stage, its offer and its history all come from that log,
   so an answer on one side is always the answer the other side sees. */

/* ---------- Dates and numbers ---------- */
const TODAY = '2026-12-26';
const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const day = (d) => { const [y, m, n] = d.split('-').map(Number); return `${n}\u00a0${MONTHS[m - 1]}\u00a0${y}`; };
const daysFrom = (a, b = TODAY) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const num = (n) => Number(n).toLocaleString('en-US');
const usd = (n) => `$${num(n)}`;
const many = (n, one, more = `${one}s`) => `${num(n)}\u00a0${n === 1 ? one : more}`;
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
const sum = (a) => a.reduce((x, y) => x + y, 0);

/* ---------- What the product knows ---------- */
const TEAM = ['Dara K.', 'Maly S.', 'Rithy P.'];
const GIVES = {
  stage: 'Grab logo on the main stage',
  booth: 'Grab booth at the venue',
  mc: 'MC mentions',
  social: 'Posts on our social media',
  codes: 'Promo codes to all guests',
};
/* What the analysis misses most often, as questions that are ready to send */
const SUGGESTED = ['How many of your guests already use Grab?', 'How do guests travel to the event?', 'Can you share results of earlier events?', 'How large are the logo and the booth, and where are they?'];
const ASKS = { ride: 'Ride vouchers', food: 'GrabFood credits', app: 'Promotion in the Grab app' };
const BUDGETS = ['Under $5,000', '$5,000 to $15,000', '$15,000 to $50,000', 'Over $50,000'];
const PARTS = [['cash', 'Cash', 'd1'], ['ride', 'GrabRide', 'd2'], ['food', 'GrabFood', 'd3'], ['express', 'GrabExpress', 'd5'], ['app', 'In-App Visibility', 'd4']];
const DUTIES = {
  logo: ['image', 'Put the Grab logo on all event materials and backdrops'],
  social: ['share-2', 'Mention Grab in social posts before, during and after the event'],
  booth: ['store', 'Give Grab a booth or promotional area at the venue'],
  mc: ['mic', 'Have the MC mention and thank Grab during the event'],
  only: ['car', 'Name Grab as your only transport partner'],
  codes: ['ticket-percent', 'Give the Grab promo codes to all guests'],
  report: ['file-text', 'Send a short report after the event'],
};
const CRITERIA = [['Audience fit', 30], ['Mobility demand', 25], ['Measurable value', 20], ['Brand visibility', 25]];
const level = (n) => (n >= 80 ? 'Excellent' : n >= 60 ? 'Good' : n >= 40 ? 'Fair' : 'Low');
/* The most cash a reviewer may offer without approval */
const cashLimit = (score) => (score >= 75 ? 5000 : score >= 55 ? 3000 : 0);
const totalOf = (offer) => sum(PARTS.map(([k]) => offer[k]?.v || 0));

/* One stage per proposal. Each role has its own words for it: [text, kind of tag, icon] */
const STAGES = {
  new: { reviewer: ['To review', 'turn', 'inbox'], organizer: ['In review', 'info', 'eye'] },
  replied: { reviewer: ['Reply received', 'turn', 'reply'], organizer: ['In review', 'info', 'eye'] },
  changes: { reviewer: ['Changes requested', 'turn', 'pencil-line'], organizer: ['Changes requested', 'info', 'pencil-line'] },
  asked: { reviewer: ['Waiting for organizer', '', 'hourglass'], organizer: ['Needs your reply', 'turn', 'message-circle-question-mark'] },
  offer: { reviewer: ['Offer sent', 'offer', 'ticket'], organizer: ['Offer received', 'turn', 'ticket'] },
  accepted: { reviewer: ['Accepted', 'ok', 'circle-check'], organizer: ['Accepted', 'ok', 'circle-check'] },
  declined: { reviewer: ['Declined', '', 'circle-minus'], organizer: ['Declined', '', 'circle-minus'] },
};
/* The entries of a log that move a proposal to another stage */
const MOVES = { sent: 'new', asked: 'asked', replied: 'replied', offer: 'offer', changes: 'changes', accepted: 'accepted', declined: 'declined' };

/* ---------- The proposals ---------- */
const MY_ORG = 'SE Asia Events Co.';
const CONTACTS = {
  'Golden Rice Events': 'Sophea M.', 'Southern Harvest': 'Vannak C.', 'Monsoon Media': 'Lina T.', 'Blue Kite Events': 'Bopha R.',
  'Green Lane Events': 'Ratana P.', 'Bamboo Stage': 'Kosal N.', 'Campus Link': 'Nary H.', 'Sunrise Sports Club': 'Phal S.',
  'Paper Boat Studio': 'Mealea O.', 'Riverlight Group': 'Sokha B.', 'Crown Events': 'Victor L.', 'Apex Motor Club': 'Rith D.',
};
const MISSING = [
  ['Guests per day', 'Needed for mobility demand', 'Can you share the expected number of guests per day?'],
  ['Audience', 'Needed for audience fit', 'Who comes to the event? Please share age groups and interests.'],
  ['What Grab gets', 'Needed for brand visibility and measurable value', 'What specific benefits will Grab receive from this partnership?'],
];

/* {name|text} marks a passage of the PDF that the analysis can quote */
const DETAILED = [
  {
    name: 'National Youth Festival', org: MY_ORG, date: '2027-01-15', place: 'Koh Pich Convention Center',
    people: 2000, crowd: 'university students aged 18 to 25',
    about: 'A large-scale youth festival for {crowd|university students across Cambodia}, with {acts|live music, tech demos, food stalls and career workshops}.',
    gives: [['stage', 'Main stage branding'], ['booth', 'Dedicated Grab booth'], ['mc', 'MC mentions'], ['social', '50K social reach'], ['codes', 'Promo codes to all attendees']],
    cash: 10000, asks: [['ride', 'Ride vouchers'], ['food', 'GrabFood credits'], ['more', 'Co-branded merchandise']],
    budget: '$15,000 to $50,000', big: true, pdf: 'Youth_Festival_Proposal.pdf', scores: [29, 22, 16, 22], reviewer: 'Dara K.', sent: '2026-12-05',
    ai: {
      verdict: 'Partner, but counter the cash at $5,000',
      reasons: [['The audience fits', 'who'], ['Cash is twice our limit', 'cash'], ['Results can be counted', 'codes']],
      risks: [['The social reach is their own number', 'social'], ['Our cash is only part of the budget', 'budget'], ['This budget needs leadership approval', 'budget']],
      criteria: [
        { why: 'They expect 2,000 students from all over Cambodia', quotes: ['who', 'crowd'], missing: 'How many of them already use Grab', assumed: 'People aged 18 to 25 often use Grab' },
        { why: '2,000 guests travel to one place, with food on site', quotes: ['who', 'place', 'acts'], missing: 'How guests travel to the event' },
        { why: 'Promo codes can be counted, the social reach is only their own number', quotes: ['codes', 'social'], missing: 'Results of earlier posts' },
        { why: 'Logo on the main stage, a booth and MC mentions', quotes: ['stage', 'booth', 'mc'], missing: 'Logo size, booth size and position' },
      ],
      deal: {
        cash: { v: 5000, t: 'Paid after the event, when your part is done' },
        ride: { v: 3000, t: '1,500 rides at 50% off\nMax KHR 8,000 per ride\n4 rides per person' },
        food: { v: 1200, t: '800 orders at 30% off\nMax KHR 6,000 per order\n7 days around the event' },
        app: { v: 2500, t: 'Banner and notification in the Grab app, 3 days' },
        duties: ['logo', 'social', 'booth', 'mc', 'only'],
      },
      assumed: '60% of guests use a ride code and 40% a food code. Codes cost Grab only when they are used',
      askFor: ['Logo size, with a picture of the design', 'Booth size and position', 'The MC reads our short script with the promo code', 'Post schedule and earlier results', 'They share the promo code of this event only', 'A short report after the event'],
    },
    log: (deal) => [{ type: 'note', d: '2026-12-23', name: 'Maly S.', text: 'Leadership has approved this budget.' }, { type: 'offer', d: '2026-12-24', offer: deal }],
  },
  {
    name: 'Riverside Music Weekend', org: MY_ORG, date: '2027-02-20', place: 'Riverside park, Phnom Penh',
    gives: [], asks: [['ride', 'Ride vouchers for our guests'], ['more', 'Cash support for the stage']],
    pdf: 'Riverside_Music_Weekend.pdf', reviewer: 'Dara K.', sent: '2026-12-06',
    pages: [
      ['## About the event', 'Two days of live music by the river, for everyone who loves a good weekend out.', '## What we ask from Grab', ['{ride|Ride vouchers for our guests}', '{cash|Cash support for the stage}'], 'Contact us and we will send you more details.'],
    ],
    draft: ['About 1,500 guests per day, so 3,000 over the weekend.', 'Mostly people aged 18 to 35 from Phnom Penh: students, young workers and families.', 'Your logo on the main stage, a booth at the entrance, and a Grab promo code on every ticket.'],
    /* The score, once the organizer has answered and the analysis has run again */
    after: {
      scores: [24, 20, 15, 19],
      ai: {
        verdict: 'Partner, with $3,000 cash for the stage',
        reasons: [['The audience fits', 'a2'], ['Many guests travel to one place', 'a1'], ['Guests see Grab in several places', 'a3']],
        risks: [['They do not say how much cash they need', 'cash'], ['The number of guests is their own estimate', 'a1']],
        criteria: [
          { why: 'The guests match the people who use Grab', quotes: ['a2', 'a1'], missing: 'How many of them already use Grab' },
          { why: 'Two full days of travel to the river and back', quotes: ['a1'], missing: 'How guests travel to the event' },
          { why: 'What they offer can be counted in part', quotes: ['a3'], missing: 'Results of earlier events' },
          { why: 'Guests see Grab in several places', quotes: ['a3'], missing: 'Logo size, booth size and position' },
        ],
        deal: {
          cash: { v: 3000, t: 'Paid after the event, when your part is done' },
          ride: { v: 1600, t: '800 rides at 50% off\nMax KHR 8,000 per ride\n2 rides per person' },
          app: { v: 1000, t: 'Banner in the Grab app, 2 days' },
          duties: ['logo', 'booth', 'codes', 'report'],
        },
        answers: [['Ride vouchers for our guests', 'Accept'], ['Cash support for the stage', 'Accept, $3,000']],
      },
    },
    log: () => [{ type: 'asked', d: '2026-12-23', questions: MISSING.map((m) => m[2]), file: true }],
  },
  {
    name: 'Campus Career Fair', org: MY_ORG, date: '2027-03-06', place: 'University sports hall, Phnom Penh',
    people: 1200, crowd: 'final year students and graduates aged 20 to 26',
    about: 'A career day with {acts|60 employers, short talks and CV checks}.',
    gives: [['stage', 'Your logo on the main stage'], ['booth', 'A booth in the main hall'], ['codes', 'A promo code on every visitor badge']],
    cash: 3000, asks: [['ride', 'Ride vouchers']], budget: '$5,000 to $15,000', pdf: 'Career_Fair_2027.pdf', scores: [23, 17, 15, 17], reviewer: 'Dara K.', sent: '2026-11-30',
    log: () => [
      { type: 'offer', d: '2026-12-17', offer: { cash: { v: 2000, t: 'Paid after the event, when your part is done' }, ride: { v: 1200, t: '600 rides at 50% off\nMax KHR 8,000 per ride\n1 ride per person' }, duties: ['logo', 'booth', 'codes', 'report'] } },
      { type: 'changes', d: '2026-12-21', text: 'We need $3,000 in cash for the stage and the sound. You can take the difference from the ride codes.' },
    ],
  },
  {
    name: 'Tech Startup Summit', org: MY_ORG, date: '2027-03-27', place: 'Innovation hub, Phnom Penh',
    people: 500, crowd: 'startup founders and developers aged 22 to 40',
    about: 'One day of {acts|talks, product demos and a pitch contest} for young companies.',
    gives: [['stage', 'Your logo on the main stage'], ['booth', 'A demo booth next to the entrance'], ['social', 'Four posts to 12K followers']],
    cash: 5000, asks: [['ride', 'Ride vouchers for speakers and guests'], ['app', 'Promotion in the Grab app']],
    budget: '$15,000 to $30,000', pdf: 'Tech_Startup_Summit.pdf', scores: [20, 14, 14, 17], reviewer: 'Dara K.', sent: '2026-12-20',
    log: () => [],
  },
  {
    name: 'City Fun Run', org: MY_ORG, date: '2027-01-10', place: 'City park, Phnom Penh',
    people: 1800, crowd: 'runners and families aged 16 to 50',
    about: 'A {acts|5 km run through the city, with music and breakfast} at the finish.',
    gives: [['stage', 'Your logo on the start and finish gates'], ['booth', 'A booth at the finish'], ['mc', 'Thanks from the MC'], ['codes', 'A promo code on every race number']],
    cash: 2000, asks: [['ride', 'Ride vouchers'], ['app', 'Promotion in the Grab app']], budget: '$5,000 to $15,000', pdf: 'City_Fun_Run.pdf', scores: [24, 21, 15, 20], reviewer: 'Dara K.', sent: '2026-11-24',
    log: () => [
      { type: 'offer', d: '2026-12-10', offer: { cash: { v: 1500, t: 'Paid after the event, when your part is done' }, ride: { v: 1700, t: '850 rides at 50% off\nMax KHR 8,000 per ride\n1 ride per person' }, app: { v: 1000, t: 'Banner in the Grab app, 2 days' }, duties: ['logo', 'booth', 'mc', 'codes'] } },
      { type: 'accepted', d: '2026-12-17' },
    ],
    tasks: [
      ['reviewer', 'Send the partnership agreement', '2026-12-18', 1], ['organizer', 'Sign the agreement', '2026-12-19', 1], ['reviewer', 'Send the logo files', '2026-12-21', 1],
      ['organizer', 'Announce the partnership in a post', '2026-12-22', 1], ['organizer', 'Reserve the space for the Grab booth', '2026-12-23', 1],
      ['organizer', 'Send the final logo placement', '2027-01-02'], ['reviewer', 'Send the promo codes and banners', '2027-01-03'], ['organizer', 'Send a short report', '2027-01-24'],
    ],
  },
  {
    name: 'Night Market Festival', org: MY_ORG, date: '2026-10-03', place: 'Old market, Phnom Penh',
    people: 2500, crowd: 'families and travelers aged 18 to 50',
    about: 'Three nights of {acts|street food, crafts and live music}.',
    gives: [['booth', 'A booth at the entrance'], ['social', 'Posts to 20K followers']],
    cash: 4000, asks: [['food', 'GrabFood credits']], budget: '$15,000 to $30,000', pdf: 'Night_Market_2026.pdf', scores: [19, 17, 10, 14], reviewer: 'Maly S.', sent: '2026-08-28',
    log: () => [{ type: 'declined', d: '2026-09-14', by: 'reviewer', reasons: ['Another Grab campaign runs in the same week'], text: 'Thank you for your proposal. We cannot support a second event in that week. Please send us your next event at least 8 weeks before it starts.' }],
  },
  {
    name: 'Street Food Evening', org: 'Golden Rice Events', date: '2027-03-21', place: 'Market street, Phnom Penh',
    gives: [], asks: [['food', 'GrabFood credits'], ['more', 'Support for the kitchen tents']],
    pdf: 'Street_Food_Evening.pdf', reviewer: 'Dara K.', sent: '2026-12-22',
    pages: [
      ['## About the event', 'Food trucks and live cooking on a closed street, from sunset to midnight.', '## What we ask from Grab', ['{food|GrabFood credits}', '{more|Support for the kitchen tents}'], 'We are happy to talk about the details.'],
    ],
    log: () => [],
  },
];

/* name | organization | date | place | guests | who comes | about | offers | cash and other requests | budget | score | stage | sent | last change | reviewer */
const ROWS = `
Regional Food Expo|Golden Rice Events|2027-01-23|Exhibition hall, Siem Reap|1800|families and food lovers aged 20 to 45|local food, cooking shows and tastings|stage booth social|4000 food app|30000|76|new|2026-12-21|2026-12-21|Maly S.
Kampot Pepper Fair|Southern Harvest|2027-02-06|Riverside square, Kampot|900|food lovers and travelers aged 25 to 50|a farmers market with tastings and live cooking|booth social|2000 ride|12000|58|new|2026-12-23|2026-12-23|Rithy P.
Lantern Night Walk|Monsoon Media|2027-02-13|Old town, Siem Reap|1500|couples and young families aged 20 to 40|an evening walk with lanterns, music and street art|stage social codes|3000 ride app|18000|74|new|2026-12-23|2026-12-23|Dara K.
Young Makers Day|Blue Kite Events|2027-02-27|City library, Phnom Penh|600|school students aged 12 to 18 with their parents|workshops in robotics, crafts and design|booth codes|1500 ride|9000|57|new|2026-12-24|2026-12-24|Maly S.
Riverside Yoga Morning|Green Lane Events|2027-03-07|Riverside park, Phnom Penh|250|adults aged 25 to 45|open air yoga with a healthy breakfast|mc social|1000 food|3000|37|new|2026-12-24|2026-12-24|Rithy P.
Battambang Art Week|Bamboo Stage|2027-03-13|Art street, Battambang|2200|students, artists and travelers aged 18 to 40|seven days of exhibitions, music and open studios|stage booth social codes|5000 ride app|42000|84|new|2026-12-25|2026-12-25|Dara K.
University Football Cup|Campus Link|2027-03-20|University stadium, Phnom Penh|3500|university students aged 18 to 24|a football tournament for 24 university teams|stage booth mc codes|5000 ride food|36000|91|new|2026-12-25|2026-12-25|Dara K.
April New Year Concert|Monsoon Media|2027-04-10|City stadium, Phnom Penh|8000|young adults aged 18 to 35|a large open air concert before the new year holiday|stage booth mc social codes|12000 ride food app|90000|95|new|2026-12-26|2026-12-26|Maly S.
Green City Ride|Green Lane Events|2027-04-18|City park, Phnom Penh|700|cyclists and families aged 20 to 50|a guided bicycle ride through the city|stage social|1500 app|7000|49|new|2026-12-23|2026-12-23|Rithy P.
Coding Camp for Girls|Blue Kite Events|2027-04-24|Science center, Phnom Penh|300|female students aged 14 to 20|two days of coding lessons and a small contest|booth codes|2000 ride food|8000|69|new|2026-12-24|2026-12-24|Maly S.
Siem Reap Half Marathon|Sunrise Sports Club|2027-03-14|Old stadium, Siem Reap|4000|runners and visitors aged 18 to 50|a 21 km run with a 5 km family run|stage booth mc codes|5000 ride app|48000|90|replied|2026-12-12|2026-12-26|Dara K.
Coffee and Music Day|Paper Boat Studio|2027-02-14|Garden house, Phnom Penh|450|young adults aged 20 to 35|small coffee brands and acoustic music|booth social|1200 food|6000|71|replied|2026-12-14|2026-12-26|Maly S.
Student Film Nights|Campus Link|2027-03-05|Open air cinema, Phnom Penh|800|university students aged 18 to 25|three evenings of short films by students|stage mc codes|2500 ride|10000|76|replied|2026-12-15|2026-12-24|Dara K.
Book and Comics Fair|Paper Boat Studio|2027-03-26|City library, Phnom Penh|1600|students and families aged 10 to 40|books, comics and drawing classes|booth mc social|3000 food|15000|75|replied|2026-12-16|2026-12-23|Rithy P.
Harbor Sunset Market|Southern Harvest|2027-02-28|Old harbor, Kampot|1200|families and travelers aged 20 to 55|local food and crafts at sunset|stage booth codes|2500 ride food|14000|77|replied|2026-12-17|2026-12-22|Maly S.
Dance Battle Finals|Monsoon Media|2027-02-21|Youth arena, Phnom Penh|1400|young people aged 16 to 28|street dance teams from eight provinces|stage booth mc social codes|6000 ride app|25000|86|changes|2026-12-06|2026-12-25|Rithy P.
Mekong Boat Parade|Riverlight Group|2027-04-03|River front, Kampong Cham|5000|families and travelers aged 15 to 60|decorated boats, music and food on the river|stage social codes|8000 ride food app|60000|79|asked|2026-12-10|2026-12-24|Dara K.
Family Science Fair|Blue Kite Events|2027-03-28|Science center, Phnom Penh|1100|families with children aged 6 to 15|experiments and shows for children|booth mc social|2000 ride|11000|56|asked|2026-12-11|2026-12-23|Maly S.
Indie Games Weekend|Paper Boat Studio|2027-04-17|Innovation hub, Phnom Penh|650|gamers and developers aged 16 to 32|new games from local developers|booth social codes|1500 food|9000|75|asked|2026-12-12|2026-12-22|Rithy P.
Charity Fun Walk|Sunrise Sports Club|2027-02-07|City park, Battambang|900|families and office teams aged 20 to 50|a 4 km walk for a children's hospital|stage mc codes|1000 ride|5000|54|asked|2026-12-13|2026-12-22|Dara K.
Old Market Food Tour|Golden Rice Events|2027-03-19|Old market, Phnom Penh|200|travelers aged 25 to 50|guided food tours in small groups|mc social codes|800 food|2500|38|asked|2026-12-14|2026-12-21|Maly S.
Street Basketball Open|Bamboo Stage|2027-04-25|Riverside courts, Phnom Penh|1300|young people aged 15 to 28|a three day tournament with 32 teams|stage booth mc codes|4000 ride food|16000|83|asked|2026-12-15|2026-12-21|Rithy P.
Jazz by the Lake|Riverlight Group|2027-05-08|Lake park, Siem Reap|700|adults aged 28 to 60|an evening of jazz by the lake|stage mc codes|2500 ride|13000|51|asked|2026-12-16|2026-12-20|Dara K.
City Design Days|Paper Boat Studio|2027-02-26|Design center, Phnom Penh|1000|designers and students aged 20 to 38|talks, workshops and a design market|booth social codes|3000 ride app|17000|77|offer|2026-12-03|2026-12-22|Maly S.
Esports Campus League|Campus Link|2027-03-12|University hall, Phnom Penh|2600|university students aged 17 to 25|the finals of a league for 16 campuses|stage booth mc social codes|5000 food app|32000|92|offer|2026-12-04|2026-12-23|Dara K.
Cooking Show Live|Golden Rice Events|2027-02-19|Riverside hall, Phnom Penh|550|home cooks and food lovers aged 25 to 50|well known cooks on a live stage|stage mc codes|2000 food|10000|74|offer|2026-12-05|2026-12-21|Rithy P.
Night Cycling Tour|Green Lane Events|2027-03-03|City park, Siem Reap|350|cyclists aged 20 to 45|an evening ride past the old town|mc social codes|1000 ride|4000|53|offer|2026-12-07|2026-12-19|Maly S.
Sunrise Beach Cleanup|Green Lane Events|2027-02-28|Public beach, Kep|400|students and volunteers aged 16 to 35|a morning of cleaning, then breakfast for all|booth mc codes|800 ride food|3000|70|offer|2026-12-08|2026-12-18|Rithy P.
Campus Food Day|Campus Link|2027-01-08|University garden, Phnom Penh|1500|university students aged 18 to 24|food stalls and a cooking contest on campus|stage booth codes|2500 food|9000|85|accepted|2026-11-20|2026-12-11|Dara K.
Harvest Food Fair|Southern Harvest|2026-11-14|City square, Kampot|2000|families aged 20 to 55|farm products and live cooking|stage booth codes|3000 ride|14000|79|accepted|2026-10-12|2026-10-27|Maly S.
Boat Festival Market|Riverlight Group|2026-11-24|River front, Phnom Penh|6000|families and travelers aged 15 to 60|a night market during the boat races|stage booth social codes|5000 ride food|45000|88|accepted|2026-10-20|2026-11-06|Dara K.
Campus Music Night|Campus Link|2026-10-23|University garden, Phnom Penh|1800|university students aged 18 to 25|student bands on an open stage|stage mc codes|2500 ride|11000|83|accepted|2026-09-18|2026-10-02|Rithy P.
Monsoon Charity Run|Sunrise Sports Club|2026-09-20|City park, Phnom Penh|1200|runners aged 18 to 50|a 10 km run for a school project|stage booth codes|2000 ride|9000|74|accepted|2026-08-21|2026-09-03|Dara K.
Startup Pitch Night|Blue Kite Events|2026-11-06|Innovation hub, Phnom Penh|400|founders and students aged 20 to 35|ten young companies on one stage|stage social codes|1500 food|6000|68|accepted|2026-10-05|2026-10-19|Maly S.
Riverside Movie Night|Bamboo Stage|2026-12-12|Riverside park, Phnom Penh|900|families and couples aged 18 to 45|two films on a large screen by the river|stage mc codes|1500 ride|7000|77|accepted|2026-11-09|2026-11-23|Rithy P.
Handmade Market Day|Paper Boat Studio|2026-12-19|Garden house, Phnom Penh|800|young adults aged 20 to 40|crafts from 50 small makers|booth social codes|1200 food|6000|71|accepted|2026-11-16|2026-12-01|Maly S.
Luxury Watch Evening|Crown Events|2026-11-28|Hotel hall, Phnom Penh|120|collectors aged 40 to 65|a private show of new watches|stage social|8000|40000|18|declined|2026-10-30|2026-11-10|Dara K.
Car Drift Show|Apex Motor Club|2026-12-05|Old airfield, Kampong Speu|1500|car fans aged 18 to 40|drift races and a car show|stage social|6000 app|28000|34|declined|2026-11-04|2026-11-17|Maly S.
Private Golf Day|Crown Events|2026-10-17|Golf club, Phnom Penh|80|club members aged 45 to 70|a golf day for club members|stage social|5000|20000|15|declined|2026-09-15|2026-09-25|Rithy P.`;

const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'proposal';
/* Braces and bars mark quotes, so text that people type may not hold them */
const clean = (s) => String(s ?? '').replace(/[{}|]/g, ' ').trim();

function fromRow(line) {
  const [name, org, date, place, people, crowd, about, gives, asks, budget, score, stage, sent, updated, reviewer] = line.split('|');
  const [cash, ...other] = asks.split(' ');
  const s = CRITERIA.map(([, max]) => Math.round((score * max) / 100));
  s[0] += score - sum(s);
  const half = addDays(sent, Math.floor(daysFrom(sent, updated) / 2));
  const questions = ['How do guests travel to the event?', 'Can you share results of an earlier event?'];
  return {
    name, org, date, place, people: +people, crowd, gives: gives.split(' ').map((k) => [k, GIVES[k]]),
    about: `{acts|${about[0].toUpperCase()}${about.slice(1)}}.`,
    cash: +cash, asks: other.map((k) => [k, ASKS[k]]), budget: usd(+budget), big: +budget >= 50000,
    pdf: `${name.replace(/[^\w]+/g, '_')}.pdf`, scores: s, reviewer, sent,
    log: (deal) => ({
      new: [],
      asked: [{ type: 'asked', d: updated, questions }],
      replied: [{ type: 'asked', d: half, questions }, { type: 'replied', d: updated, answers: ['Most guests live in the city and come by motorbike or tuk-tuk.', 'Last year about 70% of these guests came, and 120 people posted about the event.'] }, { type: 'analysis', d: updated }],
      offer: [{ type: 'offer', d: updated, offer: deal }],
      changes: [{ type: 'offer', d: half, offer: deal }, { type: 'changes', d: updated, text: 'Could you add more ride codes? Many of our guests come from other provinces.' }],
      accepted: [{ type: 'offer', d: half, offer: deal }, { type: 'accepted', d: updated }],
      declined: [{ type: 'declined', d: updated, by: 'reviewer', reasons: ['The audience does not fit'], text: 'Thank you for your proposal. Few of these guests use Grab, so we cannot support this event.' }],
    })[stage],
  };
}

const ORG_SIDE = ['sent', 'replied', 'changes', 'accepted'];
const ready = (p) => {
  const log = [{ type: 'sent', d: p.sent }, ...p.log(p.ai?.deal || (p.scores && analyse(p).deal))];
  return { ...p, id: slug(p.name), log: log.map((e) => ({ by: ORG_SIDE.includes(e.type) ? 'organizer' : 'reviewer', name: p.reviewer, ...e })) };
};
const BASE = [...DETAILED, ...ROWS.trim().split('\n').map(fromRow)].sort((a, b) => a.sent.localeCompare(b.sent)).map(ready);
/* References follow the order of arrival. National Youth Festival is GP-1041 */
const FIRST = 1041 - BASE.findIndex((p) => p.id === 'national-youth-festival');

/* ---------- What was done in this browser ---------- */
const KEY = 'grab-partnership-prototype';
let saved;
function load() {
  let s;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = saved; }
  saved = { log: [], sent: [], seen: {}, me: {}, offers: {}, people: [], ...s };
}
function save() {
  /* Without storage (some private windows) a change lasts until the next page */
  try { localStorage.setItem(KEY, JSON.stringify(saved)); return true; } catch { return false; }
}
const proposalName = (file) => clean(file.replace(/\.pdf$/i, '').replace(/_/g, ' ')) || 'Proposal';
/* PDF bytes live separately from the small JSON proposal records. */
function proposalFile(key, file) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('grab-proposal-files', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('files');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('files', file === undefined ? 'readonly' : 'readwrite');
      const store = tx.objectStore('files');
      const operation = file === undefined ? store.get(key) : file === null ? store.delete(key) : store.put(file, key);
      tx.oncomplete = () => { db.close(); resolve(operation.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  });
}
function add(p, type, more = {}) {
  load();
  saved.log.push({ p: p.id, type, d: TODAY, by: role, ...more });
  save();
}
load();

const person = (who) => ({
  ...(who === 'reviewer'
    ? { name: 'Dara K.', org: 'Grab', phone: '+855 12 000 200', email: 'dara.k@example.com' }
    : { name: 'Sari Vong', org: MY_ORG, phone: '+855 12 000 100', email: 'sari.vong@example.com' }),
  ...saved.me[who],
});
const initials = (name) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/* All proposals, with everything that follows from their logs */
function proposals() {
  return [...BASE, ...saved.sent].map((b, i) => {
    const log = [...b.log, ...saved.log.filter((e) => e.p === b.id)];
    const at = (type) => log.findLastIndex((e) => e.type === type);
    const last = (type) => log[at(type)];
    const own = b.org === MY_ORG;
    const me = own && (b.contact ?? person('organizer'));
    const answers = log.filter((e) => e.type === 'replied').flatMap((e) => e.answers);
    const files = (to) => log.slice(0, to).filter((e) => e.type === 'replied' && e.file);
    const newest = files().at(-1);
    const p = {
      ...b, log, own, no: `GP-${FIRST + i}`,
      org: own ? me.org : b.org,
      contact: own ? me : { name: CONTACTS[b.org], phone: `+855 12 000 ${300 + (Object.keys(CONTACTS).indexOf(b.org) + 1) * 7}`, email: `hello@${slug(b.org)}.example` },
      stage: MOVES[log.findLast((e) => MOVES[e.type]).type],
      updated: log.findLast((e) => MOVES[e.type] || e.type === 'message').d,
      offer: last('offer')?.offer, offers: log.filter((e) => e.type === 'offer'),
      /* Over the limit: the offer waits until leadership has approved it */
      pending: at('approval') > Math.max(at('offer'), at('declined')) ? last('approval') : null,
      reviewer: (last('assign')?.to ?? b.reviewer) === TEAM[0] ? person('reviewer').name : b.reviewer,
      questions: last('asked')?.questions, wantsFile: last('asked')?.file,
      answers, stale: at('replied') > Math.max(at('analysis'), 0),
      analyzed: last('analysis')?.d ?? b.sent,
      version: 1 + files().length, analyzedVersion: 1 + files(at('analysis') + 1).length,
      file: newest?.file ?? b.pdf, fileDate: newest?.d ?? b.sent,
      last,
    };
    if (b.after && at('analysis') > 0) Object.assign(p, b.after);
    p.score = p.scores && sum(p.scores);
    return p;
  });
}

/* ---------- The PDF, as sample text, and the quotes in it ---------- */
function sheets(p) {
  if (p.documentOnly) return [];
  const what = (a) => a.map(([k, text]) => `{${k}|${text}}`);
  const pages = [
    [`# ${p.name}`, `Partnership proposal\nPrepared by ${p.org} for Grab`, day(p.date)],
    ...(p.pages ?? [
      [...(p.about ? ['## About the event', p.about] : []), '## Date and place', `${day(p.date)}\n{place|${p.place}}`, '## Who comes', `We expect {who|${num(p.people)} ${p.crowd}}.`],
      ['## What we offer Grab', what(p.gives)],
      ['## What we ask from Grab', what([...(p.cash ? [['cash', `${usd(p.cash)} cash`]] : []), ...p.asks]), '## Budget', `The event budget is {budget|${p.budget}}.`],
    ]),
  ];
  if (p.answers?.length) pages.push(['## Answers from the organizer', ...p.answers.map((a, i) => `{a${i + 1}|${clean(a)}}`)]);
  return pages;
}
function quotes(p) {
  const found = {};
  const pages = sheets(p);
  pages.forEach((page, i) => {
    for (const [, k, text] of page.flat().join('\n').matchAll(/\{(\w+)\|([^}]*)\}/g)) found[k] = { text, page: k[0] === 'a' && /^a\d+$/.test(k) ? 'Answers' : `Page\u00a0${i + 1}` };
  });
  return found;
}

/* ---------- The sample analysis. Proposals without their own text get one from simple rules ---------- */
function analyse(p) {
  if (!p.scores) return null;
  const q = quotes(p);
  const has = (...keys) => keys.filter((k) => q[k]);
  const score = sum(p.scores);
  const max = cashLimit(score);
  const part = p.scores.map((s, i) => s / CRITERIA[i][1]);
  const pick = (i, high, middle, low) => (part[i] >= 0.68 ? high : part[i] >= 0.45 ? middle : low);
  const seen = has('stage', 'booth', 'mc');
  const guests = num(p.people || 0);
  const wants = (k) => p.asks.some(([key]) => key === k);
  const over = p.cash > max;

  const deal = {};
  const round = (n) => Math.min(1500, Math.max(50, Math.round(n / 50) * 50));
  if (Math.min(p.cash || 0, max)) deal.cash = { v: Math.min(p.cash, max), t: 'Paid after the event, when your part is done' };
  if (wants('ride') || !p.asks.length || score < 55) { const n = round(p.people * 0.4); deal.ride = { v: n * 2, t: `${num(n)} rides at 50% off\nMax KHR 8,000 per ride\n1 ride per person` }; }
  if (wants('food')) { const n = round(p.people * 0.3); deal.food = { v: n * 1.5, t: `${num(n)} orders at 30% off\nMax KHR 6,000 per order\n3 days around the event` }; }
  if (wants('app')) deal.app = { v: 1000, t: 'Banner in the Grab app, 2 days' };
  deal.duties = [...(q.stage ? ['logo'] : []), ...has('booth', 'mc', 'social', 'codes'), 'report'];

  return {
    score, max,
    verdict: score < 40 ? 'Decline, this event does not fit Grab' : !max ? 'Offer promo codes only, no cash' : over ? `Partner, but counter the cash at ${usd(max)}` : p.cash ? 'Partner, the cash is within our limit' : 'Partner, they ask for no cash',
    action: score < 40 ? 'decline' : over ? 'counter' : 'offer',
    reasons: [
      [pick(0, 'The audience fits', 'Part of the audience fits', 'The audience does not fit'), 'who'],
      ...(p.cash ? [[!max ? 'This score allows no cash' : over ? `Cash is above our limit of ${usd(max)}` : `Cash is within our limit of ${usd(max)}`, 'cash']] : []),
      q.codes ? ['Results can be counted', 'codes'] : seen.length ? [`Guests see Grab in ${seen.length > 1 ? 'several places' : 'one place'}`, seen[0]] : ['It is not clear what Grab gets', 'who'],
    ],
    risks: [
      ...(p.big ? [['This budget needs leadership approval', 'budget']] : []),
      ...(p.people < 600 ? [['Few guests for a partnership', 'who']] : []),
      ...(q.social ? [['The social reach is their own number', 'social']] : []),
      ...(p.cash ? [['Our cash is only part of the budget', 'budget']] : []),
      ['Traffic at the venue is not described', 'place'],
    ].filter(([, k]) => q[k]).slice(0, 3),
    criteria: [
      { why: pick(0, 'Most guests are in the age group that uses Grab often', 'Some guests are in the age group that uses Grab often', 'Few of these guests use Grab'), quotes: has('who'), missing: 'How many of them already use Grab' },
      { why: pick(1, `${guests} guests travel to one place`, `Some of the ${guests} guests need a ride`, 'Few guests need a ride'), quotes: has('who', 'place'), missing: 'How guests travel to the event' },
      { why: q.codes ? 'Promo codes can be counted' : q.social ? 'Posts can be counted, sales cannot' : 'Not found in the proposal', quotes: has('codes', 'social'), missing: 'Results of earlier events' },
      { why: seen.length > 1 ? 'Guests see Grab in several places' : seen.length ? 'Guests see Grab in one place' : 'Not found in the proposal', quotes: seen, missing: 'Logo size, booth size and position' },
    ],
    deal,
    assumed: '40% of guests use a ride code and 30% a food code. Codes cost Grab only when they are used',
    answers: [
      ...(p.cash ? [[`${usd(p.cash)} cash`, !max ? 'Exclude' : over ? `Counter, ${usd(max)}` : 'Accept']] : []),
      ...p.asks.map(([k, text]) => [text, k === 'more' ? 'Exclude' : 'Accept']),
    ],
    askFor: ['Logo size, with a picture of the design', ...(q.booth ? ['Booth size and position'] : []), ...(q.social ? ['Post schedule and earlier results'] : []), 'A short report after the event'],
    ...p.ai,
  };
}

/* Tasks after an offer was accepted: [whose, text, due date, done] */
function tasks(p) {
  const past = p.date < TODAY;
  const from = p.last('accepted').d;
  const base = p.tasks ?? [
    ['reviewer', 'Send the partnership agreement', addDays(from, 5)],
    ['organizer', 'Sign the agreement', addDays(from, 7)],
    ['organizer', 'Share the final event materials', p.date && addDays(p.date, -10)],
    ['reviewer', 'Send the promo codes and banners', p.date && addDays(p.date, -7)],
    ...(p.offer.duties.includes('report') ? [['organizer', 'Send a short report', p.date && addDays(p.date, 14)]] : []),
    ...(p.offer.cash ? [['reviewer', 'Pay the cash', p.date && addDays(p.date, 21)]] : []),
  ];
  return base.map(([who, text, due, done], n) => ({ who, text, due, n, done: p.log.findLast((e) => e.type === 'task' && e.n === n)?.done ?? !!(done || past) }));
}

