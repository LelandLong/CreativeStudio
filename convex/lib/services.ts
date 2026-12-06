// The "Choosing the singer" page (round 4, decision 2). Written for Diane: plain words.
// Prices and facts are from docs/music-services.md (2026-12-05); update both together.

export const SERVICES = [
  {
    id: "lyria",
    name: "Google Lyria",
    status: "on",
    price: "About 8¢ a song",
    monthly: "No monthly fee",
    pros: [
      "The cheapest of the three that we trust",
      "Made by Google, with an official way for apps like this one to use it",
      "Sings the words you approved, verse by verse",
    ],
    cons: [
      "Songs may come out shorter than 3 minutes. Tell us on the feedback card if one feels short",
      "Every song carries a hidden digital watermark that says it was made by AI (you can't hear it)",
    ],
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs Music",
    status: "off",
    price: "About 45¢ a song",
    monthly: "Plus about $6 a month while it's switched on",
    pros: [
      "Songs up to 5 minutes long",
      "Builds the song section by section, so long songs hold together",
      "The clearest rules about who owns the song",
    ],
    cons: [
      "About five times the price of Lyria per song, plus the monthly fee",
      "Leland has to sign up before you can try it",
    ],
  },
  {
    id: "minimax",
    name: "MiniMax Music",
    status: "off",
    price: "About 3¢ a song",
    monthly: "No monthly fee",
    pros: ["The cheapest per song", "Sings the words you approved"],
    cons: [
      "Reached through a go-between company, not directly",
      "Its rules about who owns the song are thin",
      "Leland has to sign up before you can try it",
    ],
  },
] as const;
