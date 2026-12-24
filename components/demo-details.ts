import type { EventRecord } from "./event-data";

/**
 * Made-up hosts, plans and numbers for the demo events in demo-events.ts, by event id.
 * The plan stands right under the event's summary, so it only adds what the summary doesn't say.
 */
type Details = Pick<EventRecord, "host" | "plan" | "sold" | "capacity" | "meetSpot">;
export const DEMO_DETAILS: Record<string, Details> = {
  0: { sold: 38, capacity: 45, host: { name: "Marcos", line: "Runs the basement and picks every trio himself." }, plan: ["Marcos opens the room half an hour before", "Two sets with a break in between", "The musicians usually stay for one more after the encore"] },
  1: { sold: 21, capacity: 28, meetSpot: "by the terrace door", host: { name: "Lucía", line: "Has run this swap since her own Erasmus year." }, plan: ["You get a name tag with the languages you speak", "Lucía pairs you up, with a new partner every 15 minutes", "The terrace stays open afterwards"] },
  2: { sold: 21, capacity: 30, meetSpot: "at the long table", host: { name: "Inés", line: "Painter. Shares the studio with four others." }, plan: ["Five studios on one floor, in any order you like", "Everything ends at the long table"] },
  3: { sold: 16, capacity: 25, meetSpot: "at the Puerta de Alcalá gate", host: { name: "Diego", line: "Knows every bench in the park." }, plan: ["Quick hellos at the gate, then an easy hour on foot", "It ends on the steps, with time to sit"] },
  4: { sold: 19, capacity: 24, host: { name: "Carmen", line: "Third generation in La Latina." }, plan: ["Starts with a classic on tap", "A bite at every stop", "Ends on a sunny square"] },
  5: { sold: 8, capacity: 10, host: { name: "Pablo", line: "Potter. Very patient with first-timers." }, plan: ["Starts with a five-minute demo", "You get your own wheel and throw two pieces", "Pick one to be fired and collect it later"] },
  6: { sold: 14, capacity: 20, meetSpot: "by the scoreboard", host: { name: "Javi", line: "Brings the balls and keeps the score." }, plan: ["A short warm-up first", "Teams are mixed on the spot, and everyone rotates in"] },
  7: { sold: 47, host: { name: "Ana", line: "Started her company in a dorm room." }, plan: ["The room asks the hard questions, you included", "Vote for a winner, then drinks"] },
  8: { sold: 112, capacity: 180, host: { name: "Sala Ventana", line: "Small stage, new bands every week." }, plan: ["Doors open with a warm-up playlist", "Static Bloom play the full album", "A DJ takes over until closing"] },
  9: { sold: 41, capacity: 50, host: { name: "Tom", line: "Comic from Leeds, in Madrid for six years." }, plan: ["Five short sets with a break for the bar", "The comics hang around afterwards"] },
  10: { sold: 63, host: { name: "Yolanda", line: "Teaches the basics in half an hour." }, plan: ["No partner needed, everyone rotates", "The floor stays open for three hours"] },
  11: { host: { name: "Madrid Winter Market", line: "Stalls from small local makers." }, plan: ["Gifts from small local makers", "Hot chocolate by the big tree", "The lights are best after dark"] },
  12: { sold: 18, capacity: 30, meetSpot: "by the bag drop", host: { name: "Nico", line: "Runs at the pace of the last person." }, plan: ["Leave your bag at the start", "Nobody gets left behind", "Bring water and a warm layer for the top"] },
  13: { sold: 17, capacity: 20, host: { name: "Elena", line: "Grew up two streets away." }, plan: ["You meet at the first bar", "A small plate comes with every glass", "Ends where the locals end"] },
  14: { sold: 31, host: { name: "Open Wall Collective", line: "Eight young artists, one space." }, plan: ["Look around at your own pace", "The artists say a short hello halfway through"] },
  15: { sold: 19, capacity: 24, meetSpot: "by the game shelf", host: { name: "Sara", line: "Explains any game in five minutes." }, plan: ["Every table has someone who knows the rules", "Swap tables whenever you like"] },
  16: { sold: 27, capacity: 40, host: { name: "Azotea Sessions", line: "A bar with the skyline as wallpaper." }, plan: ["Take the lift to the top floor", "Tables are shared, so you'll end up talking to someone"] },
  17: { sold: 86, host: { name: "Bea", line: "Collects vinyl. Plays all of it." }, plan: ["Leave your coat at the door", "Bea takes requests before midnight"] },
  18: { sold: 44, capacity: 60, host: { name: "Cine Azotea", line: "Old films, open sky." }, plan: ["Seats are first come, first served", "The bar has hot drinks all night"] },
  19: { sold: 72, capacity: 80, host: { name: "Teatro Nocturno", line: "Ballet for people who have never seen one." }, plan: ["Starts with a two-minute intro to what you'll see", "One short break between the classic and the modern half"] },
  20: { sold: 17, capacity: 30, meetSpot: "at the poetry shelf", host: { name: "Clara", line: "Bookseller. Reads faster than you talk." }, plan: ["Three guests read first", "The open mic is only for those who feel like it", "Books stay out on the tables afterwards"] },
};
