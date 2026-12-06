// The questions Diane answers, and the choices offered. The ONE home for this list:
// the page fetches it from the server (choices:get), so nothing is duplicated.
// Modelled on yourmelody.ai's flow plus two yourmelody.org prompts (decisions.md, round 2).

export const RECIPIENTS = [
  { id: "partner", label: "My partner" },
  { id: "child", label: "My child" },
  { id: "grandchild", label: "My grandchild" },
  { id: "friend", label: "A friend" },
  { id: "parent", label: "Mom or Dad" },
  { id: "grandparent", label: "Grandma or Grandpa" },
  { id: "sibling", label: "My brother or sister" },
  { id: "other", label: "Someone else" },
] as const;

export const OCCASIONS = [
  "Birthday", "Anniversary", "Christmas", "Valentine's Day", "Mother's Day", "Father's Day",
  "Saying I love you", "Wedding", "Graduation", "New baby", "Retirement", "Thank you",
  "Just because", "In loving memory",
] as const;

/** The occasions shown first for each recipient; the rest sit behind "More occasions". */
export const FIRST_OCCASIONS: Record<string, string[]> = {
  partner: ["Birthday", "Anniversary", "Valentine's Day", "Christmas", "Saying I love you", "Wedding"],
  child: ["Birthday", "Graduation", "Christmas", "Saying I love you", "New baby", "Just because"],
  grandchild: ["Birthday", "Christmas", "New baby", "Graduation", "Saying I love you", "Just because"],
  friend: ["Birthday", "Thank you", "Wedding", "Retirement", "Just because", "In loving memory"],
  parent: ["Birthday", "Mother's Day", "Father's Day", "Anniversary", "Thank you", "In loving memory"],
  grandparent: ["Birthday", "Christmas", "Anniversary", "Thank you", "Just because", "In loving memory"],
  sibling: ["Birthday", "Wedding", "Graduation", "Thank you", "Just because", "In loving memory"],
  other: ["Birthday", "Thank you", "Christmas", "Retirement", "Just because", "In loving memory"],
};

/** Trait chips by recipient. "Add your own" is always offered too. */
export const TRAITS: Record<string, string[]> = {
  partner: ["Laughs at their own jokes", "Steals my fries", "Sings in the car", "Always cold", "Early riser", "Hopeless romantic"],
  child: ["Loves dinosaurs", "Dances before breakfast", "Won't sleep without a toy", "Asks why about everything", "Fearless on the swings", "Giggles at everything"],
  grandchild: ["Best hugs in the family", "Loves dinosaurs", "Asks why about everything", "Dances in the kitchen", "Helps me bake", "Fearless on the swings"],
  friend: ["Always shows up", "Terrible taste in movies", "Road-trip DJ", "Laugh you hear from across the room", "Gives the best advice", "Never forgets a birthday"],
  parent: ["Fixes everything", "Calls every Sunday", "Dad jokes", "Tells the same story", "Garden-obsessed", "Worries about everyone"],
  grandparent: ["Tells the same story", "Always has treats", "Garden-obsessed", "Calls every Sunday", "Best hugs in the family", "Teaches me card games"],
  sibling: ["Knows all my secrets", "Steals my clothes", "Partner in crime", "Always competitive", "Makes me laugh", "Calls me out"],
  other: ["Always kind", "Makes everyone laugh", "Works so hard", "Generous to a fault", "Brave", "Loyal"],
};

/** Past-tense chips for songs in loving memory. */
export const MEMORY_TRAITS = [
  "Always had a story", "Lit up every room", "Never missed a game", "Cooked for everyone",
  "Laughed with their whole body", "Held us all together",
];

export const DETAILS = [
  { id: "memories", label: "Your best memories with them", hint: "How you met, the years that mattered, the jokes only the two of you get…", max: 1000 },
  { id: "saying", label: "Something they always say", hint: "", max: 200 },
  { id: "place", label: "An inside joke or a place that's yours", hint: "", max: 300 },
  { id: "heart", label: "A word from the heart", hint: "What you'd most like the song to say to them. It becomes the heart of the chorus.", max: 300 },
  { id: "other", label: "Anything else for the song?", hint: "Tell it in your own words.", max: 2000 },
] as const;

export const FEELS = [
  "Playful and funny", "Happy tears", "Celebratory", "Romantic", "Warm remembrance",
  "Quiet and peaceful", "Grateful",
] as const;

export const GENRES = [
  { id: "Acoustic Pop", sound: "acoustic pop with acoustic guitar, light percussion and warm harmonies" },
  { id: "Piano Ballad", sound: "piano ballad with soft strings" },
  { id: "R&B / Soul", sound: "smooth R&B and soul with electric piano, bass and gentle drums" },
  { id: "Country", sound: "modern country with acoustic and steel guitar, fiddle and a steady beat" },
  { id: "Upbeat Pop", sound: "bright upbeat pop with handclaps, synths and a big chorus" },
  { id: "Feel-Good Rock", sound: "feel-good rock with electric guitars, bass and drums" },
  { id: "Hip-Hop", sound: "laid-back hip-hop with a warm beat and a sung chorus" },
  { id: "Folk / Singer-Songwriter", sound: "folk singer-songwriter with fingerpicked guitar and light harmonies" },
  { id: "Hymn / Gospel", sound: "gospel with organ, piano and a choir behind the lead" },
  { id: "Kids' Party", sound: "cheerful children's party song with bouncy rhythm and sing-along chorus" },
  { id: "Gentle Lullaby", sound: "gentle lullaby with music box, soft guitar and hushed vocals" },
] as const;

export const VOICES = ["Female voice", "Male voice"] as const;

const KID_RECIPIENTS = new Set(["child", "grandchild"]);
const ROMANTIC_RECIPIENTS = new Set(["partner"]);
const MEMORIAL_FEELS = ["Warm remembrance", "Quiet and peaceful", "Grateful"];
const MEMORIAL_GENRES = ["Piano Ballad", "Folk / Singer-Songwriter", "Hymn / Gospel", "Acoustic Pop"];

/** The feels offered for this recipient and occasion. */
export function feelsFor(recipient: string, occasion: string): string[] {
  if (occasion === "In loving memory") return [...MEMORIAL_FEELS];
  return FEELS.filter((f) => f !== "Romantic" || ROMANTIC_RECIPIENTS.has(recipient));
}

/** The genres offered for this recipient and occasion. */
export function genresFor(recipient: string, occasion: string): string[] {
  if (occasion === "In loving memory") return [...MEMORIAL_GENRES];
  return GENRES.map((g) => g.id).filter(
    (g) => (g !== "Kids' Party" && g !== "Gentle Lullaby") || KID_RECIPIENTS.has(recipient) || occasion === "New baby",
  );
}

/** Pre-filled sound choices, so Diane can tap straight through. */
export function defaultsFor(recipient: string, occasion: string): { feel: string; genre: string; voice: string } {
  const voice = "Female voice";
  if (occasion === "In loving memory") return { feel: "Warm remembrance", genre: "Piano Ballad", voice };
  if (occasion === "New baby") return { feel: "Happy tears", genre: "Gentle Lullaby", voice };
  if (KID_RECIPIENTS.has(recipient) && occasion === "Birthday") return { feel: "Celebratory", genre: "Kids' Party", voice };
  if (recipient === "partner" && ["Anniversary", "Valentine's Day", "Saying I love you", "Wedding"].includes(occasion))
    return { feel: "Romantic", genre: "Country", voice };
  if (occasion === "Thank you" || occasion === "Retirement") return { feel: "Grateful", genre: "Acoustic Pop", voice };
  if (occasion === "Christmas") return { feel: "Happy tears", genre: "Acoustic Pop", voice };
  if (occasion === "Birthday" || occasion === "Graduation") return { feel: "Celebratory", genre: "Upbeat Pop", voice };
  return { feel: "Happy tears", genre: "Acoustic Pop", voice };
}

export function soundOf(genre: string): string {
  return GENRES.find((g) => g.id === genre)?.sound ?? genre;
}
