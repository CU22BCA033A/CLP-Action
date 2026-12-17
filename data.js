/* Default league data. Everything here can be changed on the Setup page.
   Player names are placeholders: import your real list as CSV. */
window.CPL_DEFAULTS = {
  settings: {
    leagueName: "CPL Auction",
    season: "Season 3",
    currency: "pts",
    purse: 10000,
    minSquad: 11,
    maxSquad: 15,
    timerSeconds: 30,
    // Bid increment slabs: while the current bid is below `upTo`, raise by `step`.
    increments: [
      { upTo: 1000, step: 50 },
      { upTo: 3000, step: 100 },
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
  players: [
    ["Arjun Rao", "Batter", "M"], ["Kiran Shetty", "All-Rounder", "M"], ["Rahul Nair", "Bowler", "M"], ["Vikram Joshi", "Wicket-Keeper", "M"],
    ["Aditya Kulkarni", "Batter", "A"], ["Sanjay Gowda", "Bowler", "A"], ["Nikhil Menon", "All-Rounder", "A"], ["Pranav Iyer", "Batter", "A"],
    ["Rohan Das", "Bowler", "A"], ["Manish Hegde", "All-Rounder", "A"], ["Tejas Patil", "Wicket-Keeper", "A"], ["Harsha Reddy", "Bowler", "A"],
    ["Sameer Khan", "Batter", "B"], ["Deepak Bhat", "Bowler", "B"], ["Karthik Murthy", "All-Rounder", "B"], ["Varun Pillai", "Batter", "B"],
    ["Ajay Naik", "Bowler", "B"], ["Suresh Kamath", "All-Rounder", "B"], ["Gautam Shenoy", "Batter", "B"], ["Yash Desai", "Wicket-Keeper", "B"],
    ["Ishaan Verma", "Bowler", "B"], ["Abhay Jain", "All-Rounder", "B"], ["Chirag Mehta", "Batter", "B"], ["Dhruv Saxena", "Bowler", "B"],
    ["Ravi Kumar", "Batter", "C"], ["Mohan Lal", "Bowler", "C"], ["Naveen Prasad", "All-Rounder", "C"], ["Om Prakash", "Batter", "C"],
    ["Pavan Achar", "Bowler", "C"], ["Rakesh Gupta", "All-Rounder", "C"], ["Sunil Yadav", "Batter", "C"], ["Tarun Sinha", "Bowler", "C"],
    ["Uday Kiran", "Wicket-Keeper", "C"], ["Vinay Raj", "All-Rounder", "C"], ["Akash Mishra", "Batter", "C"], ["Bharath Gowda", "Bowler", "C"],
    ["Chetan Rao", "All-Rounder", "C"], ["Darshan K", "Batter", "C"], ["Eshwar M", "Bowler", "C"], ["Faisal Ahmed", "All-Rounder", "C"],
    ["Ganesh Hegde", "Batter", "C"], ["Hemanth S", "Bowler", "C"], ["Imran Sheikh", "All-Rounder", "C"], ["Jagadish B", "Batter", "C"],
    ["Kunal Shah", "Bowler", "C"], ["Lokesh R", "All-Rounder", "C"], ["Mahesh T", "Wicket-Keeper", "C"], ["Nandan P", "Batter", "C"],
    ["Prajwal N", "Bowler", "C"], ["Rajat Singh", "All-Rounder", "C"], ["Shreyas V", "Batter", "C"], ["Tushar G", "Bowler", "C"],
    ["Umesh D", "All-Rounder", "C"], ["Vivek A", "Batter", "C"], ["Yogesh L", "Bowler", "C"], ["Zubin F", "All-Rounder", "C"],
    ["Anil C", "Batter", "C"], ["Bhuvan J", "Bowler", "C"], ["Charan H", "All-Rounder", "C"], ["Dinesh W", "Wicket-Keeper", "C"]
  ]
};
