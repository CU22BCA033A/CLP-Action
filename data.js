/* Default league data. Everything here can be changed on the Setup page.
   Add or import more players on the Players page. */
window.CPL_DEFAULTS = {
  settings: {
    leagueName: "CPL Auction",
    season: "Season 3",
    currency: "pts",
    purse: 5000,
    minSquad: 5,
    maxSquad: 7,
    timerSeconds: 30,
    // Bid increment slabs: while the current bid is below `upTo`, raise by `step`.
    increments: [
      { upTo: 1000, step: 50 },
      { upTo: 2000, step: 100 },
      { upTo: Infinity, step: 250 }
    ],
    order: "sets" // "sets" = Marquee, A, B, C in order (random within a set); "random"; "list"
  },
  sets: [
    { id: "M", name: "Marquee", base: 500 },
    { id: "A", name: "Set A", base: 300 },
    { id: "B", name: "Set B", base: 200 },
    { id: "C", name: "Set C", base: 100 }
  ],
  teams: [
    { name: "Magadha Lions", short: "ML", color: "#F59E0B", owner: "" },
    { name: "Chalukya Challengers", short: "CC", color: "#0284C7", owner: "" },
    { name: "Maurya Strikers", short: "MS", color: "#10B981", owner: "" },
    { name: "Rashtrakuta Warriors", short: "RW", color: "#8B5CF6", owner: "" }
  ],
  // CPL Season 2 (2026) players, from the public Chanakya University campus project
  // (github.com/varshithachari/DBMS-, data/cplData.js, sourced from CricHeroes).
  // Only 2 of the 4 Season 2 squads were listed there. Sets are a suggestion:
  // captains = Marquee, all-rounders and keepers = Set A, specialists = Set B, substitutes = Set C.
  players: [
    ["Vidya Sagar", "All-Rounder", "M"], ["Shastri", "All-Rounder", "M"],
    ["Chethan Yadav", "All-Rounder", "A"], ["Thayaanithi V V", "All-Rounder", "A"], ["Yuvi Yuvi", "All-Rounder", "A"],
    ["Ajay Chandra", "All-Rounder", "A"], ["Akash K", "All-Rounder", "A"], ["Manoj Kumar Reddy A", "All-Rounder", "A"],
    ["Mayur Krishna", "All-Rounder", "A"], ["Gagan Deep", "Wicket-Keeper", "A"], ["Ganesh", "Wicket-Keeper", "A"],
    ["Reyansh P", "Batter", "B"], ["Venki", "Batter", "B"], ["Dheemanth", "Batter", "B"], ["Mahadevaprasad", "Batter", "B"],
    ["Pradyumna Patil", "Batter", "B"], ["Chethan Mb", "Batter", "B"],
    ["Neeraj", "Bowler", "B"], ["Raghu Pujari", "Bowler", "B"], ["Maharshi Mn", "Bowler", "B"], ["Sharath", "Bowler", "B"],
    ["Vishnu Suhas Reddy", "Bowler", "B"],
    ["Chakri", "Batter", "C"], ["Sathiyapriya", "All-Rounder", "C"]
  ]
};
