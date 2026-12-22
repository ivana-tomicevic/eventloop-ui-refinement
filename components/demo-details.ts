import type { EventRecord } from "./event-data";

/** Made-up hosts, plans and numbers for the demo events in event-data.ts, by event id. */
type Details = Pick<EventRecord, "host" | "plan" | "sold" | "capacity" | "meetSpot">;
export const DEMO_DETAILS: Record<string, Details> = {
  0: { sold: 38, capacity: 45, host: { name: "Marcos", line: "Runs the basement and picks every trio himself." }, plan: ["Find a table, order something slow", "Two sets with a break in between", "Stay for one more after the encore"] },
  1: { sold: 21, capacity: 28, meetSpot: "by the terrace door", host: { name: "Lucía", line: "Has run this swap since her own Erasmus year." }, plan: ["Get a name tag with the languages you speak", "Lucía pairs you up, new partner every 15 minutes", "Stay on the terrace as long as you like"] },
  2: { sold: 21, capacity: 30, meetSpot: "at the long table", host: { name: "Inés", line: "Painter. Shares the studio with four others." }, plan: ["Walk through five open studios", "Ask the artists anything", "Vermouth at the long table"] },
  3: { sold: 16, capacity: 25, meetSpot: "at the Puerta de Alcalá gate", host: { name: "Diego", line: "Knows every bench in the park." }, plan: ["Meet at the gate, quick hellos", "A slow loop around the lake", "Sunset from the steps"] },
  4: { sold: 19, capacity: 24, host: { name: "Carmen", line: "Third generation in La Latina." }, plan: ["Start with a classic vermouth on tap", "Walk to two more bars, a bite in each", "End on a sunny square"] },
  5: { sold: 8, capacity: 10, host: { name: "Pablo", line: "Potter. Very patient with first-timers." }, plan: ["Watch a five-minute demo", "Throw two pieces at your own wheel", "Pick one to be fired and collect it later"] },
  6: { sold: 14, capacity: 20, meetSpot: "by the scoreboard", host: { name: "Javi", line: "Brings the balls and keeps the score." }, plan: ["Warm up together", "Teams are mixed on the spot", "Short games, everyone rotates in"] },
  7: { sold: 47, host: { name: "Ana", line: "Started her company in a dorm room." }, plan: ["Five students pitch, five minutes each", "The room asks the hard questions", "Vote for a winner, then drinks"] },
  8: { sold: 112, capacity: 180, host: { name: "Sala Ventana", line: "Small stage, new bands every week." }, plan: ["Doors and a warm-up playlist", "Static Bloom play the full album", "DJ until closing"] },
  9: { sold: 41, capacity: 50, host: { name: "Tom", line: "Comic from Leeds, in Madrid for six years." }, plan: ["Grab a drink and a seat", "Five comics, short sets", "Meet them at the bar after"] },
  10: { sold: 63, host: { name: "Yolanda", line: "Teaches the basics in half an hour." }, plan: ["Beginner class, no partner needed", "Social dancing, partners rotate", "Stay as late as you want"] },
  11: { host: { name: "Madrid Winter Market", line: "Stalls from small local makers." }, plan: ["Wander between the stalls", "Churros and hot chocolate", "Stay for the lights"] },
  12: { sold: 18, capacity: 30, meetSpot: "by the bag drop", host: { name: "Nico", line: "Runs at the pace of the last person." }, plan: ["Meet and leave your bag", "An easy 5K, nobody left behind", "Stretch on the rooftop with a view"] },
  13: { sold: 17, capacity: 20, host: { name: "Elena", line: "Grew up two streets away." }, plan: ["Meet by the first bar", "Four stops with a glass and a small plate at each", "End where the locals end"] },
  14: { sold: 31, host: { name: "Open Wall Collective", line: "Eight young artists, one space." }, plan: ["Look around at your own pace", "A short hello from the artists", "A drink and a chat by the wall"] },
  15: { sold: 19, capacity: 24, meetSpot: "by the game shelf", host: { name: "Sara", line: "Explains any game in five minutes." }, plan: ["Get a seat at a table that needs a player", "Learn a new game together", "Swap tables or ask for the rematch"] },
  16: { sold: 27, capacity: 40, host: { name: "Azotea Sessions", line: "A bar with the skyline as wallpaper." }, plan: ["Take the lift to the top", "Try one of the signature cocktails", "Stay for the city lights"] },
  17: { sold: 86, host: { name: "Bea", line: "Collects vinyl. Plays all of it." }, plan: ["Drop your coat", "Disco and funk, vinyl only", "Dance until late"] },
  18: { sold: 44, capacity: 60, host: { name: "Cine Azotea", line: "Old films, open sky." }, plan: ["Pick a seat and a blanket", "A classic film under the stars", "Stay for a hot drink"] },
  19: { sold: 72, capacity: 80, host: { name: "Teatro Nocturno", line: "Ballet for people who have never seen one." }, plan: ["A two-minute intro to what you'll see", "Classic pieces, a short break", "Modern pieces to finish"] },
  20: { sold: 17, capacity: 30, meetSpot: "at the poetry shelf", host: { name: "Clara", line: "Bookseller. Reads faster than you talk." }, plan: ["Three short readings", "Open mic, only if you feel like it", "Book talk with whoever is next to you"] },
};
