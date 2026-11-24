type DrillEntry = { id: string; title: string };

function normalizeTitle(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

const recommendationTargets: Array<{ drillId: string; recommendationTitles: string[] }> = [
  { drillId: "f61f5c97-379a-4dbe-a4fc-56e41bc69320", recommendationTitles: ["Jimmy Butler Drill"] },
  { drillId: "08919e4a-de23-496f-8c24-48fbd15a7346", recommendationTitles: ["10 Creative Layup Series"] },
  { drillId: "4995b77f-dbe9-400a-8fcb-941f4a451398", recommendationTitles: ["The 100-3's Structured Make", "Catch & Shoot 3's"] }, // Catch & Shoot 3's
  { drillId: "9b68fc0a-91de-4ed5-9033-6e6b60a9299e", recommendationTitles: ["40 Mid-Range Pull-Up Ladder", "Mid Range Pull-ups"] }, // Mid Range Pull-ups
  { drillId: "f460f721-91ba-40c9-a40f-85f1f6b71e19", recommendationTitles: ["Handlz 15-Minute Daily Ball-Handling Workout"] }, // Pound Dribbles
  { drillId: "ae248998-ecac-4ff5-8ff2-bb563322c127", recommendationTitles: ["Sprints into 2 Pressure Free Throws", "Conditioning Free Throws"] }, // Conditioning Free Throws
  { drillId: "ca7c7b90-7da3-4c7f-a5da-f6ff0f9d5df6", recommendationTitles: ["The “Blinders-On” 1v1 or Pickup Test Rep", "2 In a Row to Move on"] }, // 2 in a Row to Move On
  { drillId: "f74eb037-d6be-42e1-a1b3-b31a873807d9", recommendationTitles: ["Feel-Based Warmup (Swish Feedback)", "Form Shots", "Form Shots 2 Handed"] }, // Form Shots
  { drillId: "6231dcfa-53ea-4123-a545-5c28c429def7", recommendationTitles: ["Mid-Range 2-Dribble Pull-Up (Feel Scoring)"] }, // 2 Dribble Pull Ups
  { drillId: "dee9676f-64b7-466e-a3f9-915a97aa701b", recommendationTitles: ["Follow-Through Threes (Freeze the Frame)", "C&S Follow Through", "Side Step 2nd Hash — Hold Follow-Through"] }, // Side Step 2nd Hash — Hold Follow-Through
  { drillId: "dd20e737-bdf5-45b2-b9f9-f36c6681cd90", recommendationTitles: ["Side Step"] }, // Side Step 3's
  { drillId: "a7c49200-c516-4459-ab2f-ae16ddd48548", recommendationTitles: ["Step Back"] }, // Step Back 3's
  { drillId: "24432828-caf4-41a6-91e2-ce8405e6833a", recommendationTitles: ["1 Dribble Pull Up", "1 Dribble Pull-Ups"] }, // 1 Dribble Elbow Pull Ups
  { drillId: "0ee8d6c4-ba66-4c63-834f-c4fc7cfeca78", recommendationTitles: ["Alternate 1-2 2 Foot Step In's From Wing", "Plant & Absorb"] }, // Alternate 1-2 / 2-Foot Step-Ins
  { drillId: "bd0b3053-f01d-4f70-9efb-da802a584888", recommendationTitles: ["1-2 Pointers"] }, // 1-2 3 Pointer Footwork
  { drillId: "d1e98cbb-47df-4569-8e6e-61c8b4e674da", recommendationTitles: ["2 Foot 3 Pointers", "2nd Foot Spring"] }, // 2 Foot Catch & Shoot 3's
  { drillId: "64eb432b-6479-4996-b3f8-e5ca815791e6", recommendationTitles: ["Wing Curls", "Curl 3's - Flare 3's"] }, // Curling Wing 3's
  { drillId: "61c8f967-1a01-47a7-acc0-ed77b88d1c29", recommendationTitles: ["Off Screen Momentum"] }, // Curl 2 Dribble Pull Ups
  { drillId: "c4d8af75-8917-4321-a726-a4f581bbd8a3", recommendationTitles: ["Baseline to Baseline 3's"] }, // Full Court Star Drill
  { drillId: "8b5d7f41-6c98-4a41-8a23-ee9ca3a318e7", recommendationTitles: ["17's into MR Pullups", "17's w/ Mid Range Pullups"] }, // 17's w/ Mid Range Pullups
  { drillId: "898b30a3-1ef6-4f6b-a3e4-e0e42785aabc", recommendationTitles: ["Transition 3's Top of Key", "Transition 3's"] }, // Transition 3's
  { drillId: "9695e0ae-3a20-44ae-894e-26cfdeda76d1", recommendationTitles: ["Corner to Corner 3's"] }, // Corner to Corner 3's
  { drillId: "d8ff2c9b-6686-4588-949e-dfabcd65ee01", recommendationTitles: ["Combo Move High Ball Screen Down Hill Attack 2 Dribble MR & Pop 3"] }, // Combo Move High Ball Screen Down Hill Attack 2 Dribble MR
  { drillId: "d8ff2c9b-6686-4588-949e-dfabcd65ee01", recommendationTitles: ["Combo Move High Ball Screen Down Hill Attack 2 Dribble MR"] },
  { drillId: "807bb61c-1400-4b33-9773-f6da14d3c72e", recommendationTitles: ["1-2-3-5 Score Shooting Game", "1-2-3-5 Shooting Game"] }, // 1-2-3-5 Shooting Game
  { drillId: "b6893568-6b5c-4408-8e01-5c79bba8536a", recommendationTitles: ["Set Goal Streak Shooting", "Make X 3's in a Row"] }, // Make X 3's in a Row
  { drillId: "0d0d362f-e7e1-435f-bc6d-58feb29dea1e", recommendationTitles: ["Gentle Guide Hand", "Guide Hand Leaves Early"] }, // Form Shots — Guide Hand Off
  { drillId: "e87d1c6b-2f5b-4415-885d-cb338e9be3ed", recommendationTitles: ["Jab Return"] }, // Jab Return
  { drillId: "a8a7f18e-4236-4b04-90f8-7d070d88478b", recommendationTitles: ["Triple Threat Jab and Attack MR"] }, // Triple Threat Jab and Attack MR
  { drillId: "52773440-0c12-4ba8-9eb9-2dc39d44ed69", recommendationTitles: ["Turnarounds"] }, // Turnarounds
  { drillId: "1d69d1f3-2b7a-4e3c-99da-17301648aa2f", recommendationTitles: ["Side Twist Shots"] }, // Side Twist Shots
  { drillId: "b3a380d0-2df4-463e-9a31-1130c14ebdd8", recommendationTitles: ["Spin Out Leg Kicks"] }, // Spin-Out Leg Kicks
  { drillId: "fd4b7393-657c-4400-a0eb-b7c10f6610b6", recommendationTitles: ["Spins"] }, // Spin Shots
  { drillId: "9a57b5f7-300b-4d7c-ad3d-320c2471a885", recommendationTitles: ["3 Little Dips"] }, // 3 Little Dips
  { drillId: "75aed8a1-dfcf-4ff0-a07d-ee2c53989449", recommendationTitles: ["3 Little Dips From Deep"] }, // 3 Little Dips From Deep
  { drillId: "150eee91-ec47-41b2-853e-373c53d5d728", recommendationTitles: ["Bounce Set Drills", "Bounce Set Shot"] }, // Bounce Set Mid Range
  { drillId: "97fc97f5-3596-4f7f-969f-deec153a860f", recommendationTitles: ["Over the Backboard Shooting"] }, // Over the Backboard
  { drillId: "6af3e7ac-a789-418b-9088-0c73b5fdf9ff", recommendationTitles: ["High Arc Mid-Range"] }, // High Arcing Mid Range Pullups
  { drillId: "2a6f69e8-c56f-4827-9e69-c0170b669111", recommendationTitles: ["High Arc 3-Point"] }, // High Arcing 3's
  { drillId: "081c7220-5a7d-4f5b-9832-01d105a07fe3", recommendationTitles: ["Eyebrow Elbow Finish"] }, // Elbow Jumpers
  { drillId: "700beffa-3bc6-40e4-b3c5-ae3407b5c355", recommendationTitles: ["Free Throw Level Side Step Follow Through"] }, // Free-Throw-Level Side Step — Follow-Through
  { drillId: "9be5899b-7113-4fef-baee-145c79a60676", recommendationTitles: ["Start From Logo: 2 Dribbles, Pull Up, Follow Through"] }, // Start From Logo 2 Dribbles Pull Up
  { drillId: "90c6fb0d-b3ae-4f49-a83f-9ecdfbc70648", recommendationTitles: ["Free Throws (One Focus)"] }, // Free Throws
  { drillId: "2c0a2137-060d-47a6-b637-b2c9f1691563", recommendationTitles: ["1 Hand Form Shooting", "1 Hand Form Shots"] }, // Form Shots — 1 Handed
  { drillId: "0c1eb608-3dfd-4d44-a9e1-29c5a8cc1ab4", recommendationTitles: ["Form Shots Balance & Floor"] }, // Form Shots Balance & Floor
  { drillId: "e2a8bba1-aab7-42c0-8007-76717a41585f", recommendationTitles: ["1 Dribble Step Forwards"] }, // 1 Dribble Step Forwards
  { drillId: "74b5b58b-27c3-4292-aea4-0c49a128c2e2", recommendationTitles: ["Penny Form Shots"] }, // Form Shots — Penny
  { drillId: "1cb0cff8-114e-4405-8073-e340ee06575e", recommendationTitles: ["Form Shots: Ball Moves First"] }, // Form Shots — Ball Moves First
  { drillId: "48856b15-2fce-4414-bdbe-c633b90fd91b", recommendationTitles: ["Form Shots: Hips Load"] }, // Form Shots — Hips Load
  { drillId: "527d4a31-9078-4745-829c-934c7e5c7782", recommendationTitles: ["Quick 1 Dribbles", "Quick 1 Dribble 3's"] }, // Quick 1 Dribbles
  { drillId: "456c1151-ca49-4069-9bb7-659cb30b717b", recommendationTitles: ["Attack Dribble Quick Pound Stop MR"] }, // Attack Dribble Quick Pound Stop MR
  { drillId: "bbdb2588-0555-4ada-af52-0c9bd2a1eb51", recommendationTitles: ["Attack Dribble Quick Pound Stop 3PT"] }, // Attack Dribble Quick Pound Stop 3PT
  { drillId: "dc6d6dad-bb12-4e44-864b-0916b0300322", recommendationTitles: ["Duncan Robinson Drill"] }, // Duncan Robinson Drill
  { drillId: "934d0496-2d8a-4896-a99d-c9f95f1c8887", recommendationTitles: ["3 Point Off Ball Shooting", "Off Ball Shooting"] }, // Off Ball Shooting
  { drillId: "b9ac1f34-40b5-4946-a326-08897ec9582e", recommendationTitles: ["Split Action Shooting"] }, // Split Action Shooting
  { drillId: "51e0bbc9-c8c2-4bf5-93c2-566528fda3d0", recommendationTitles: ["Star Drill"] }, // Star Drill
  { drillId: "756cf02d-5ed3-41b4-96a5-b7d48733a73d", recommendationTitles: ["3 Dribbles Attacking"] }, // 3 Dribbles Attacking
  { drillId: "b89ccb1d-034c-4a1a-b4f2-5cd972a0b8f0", recommendationTitles: ["1 Leg 2 Foot Shot"] }, // 1 Leg 2 Foot Balance Shots
  { drillId: "42326ed2-e245-43c8-83d9-a41e429b8b13", recommendationTitles: ["The Warmup"] }, // The Warmup
  { drillId: "dd59c7f0-a669-45b2-945b-a72a4e7a77cc", recommendationTitles: ["Top of the Key 3's"] }, // Top of the Key 3's
  { drillId: "25e83ad1-e32c-4b71-952e-fc60024ad881", recommendationTitles: ["Masterclass Volume Shooting"] }, // Masterclass Volume Shooting
  { drillId: "ede48d4c-6796-4a0e-b7bc-c41aeada45b1", recommendationTitles: ["Dame Drill"] }, // Dame Drill
  { drillId: "18094142-943d-4a94-bd52-ea3f9e926734", recommendationTitles: ["Ball Screen Drill #1"] }, // Ball Screen Drill #1
  { drillId: "2920cdeb-7bab-4bd4-a2d4-eaf872f5265b", recommendationTitles: ["Make ___ FT's to Leave"] },
];

const recommendationIdByTitle = new Map<string, string>();
for (const target of recommendationTargets) {
  for (const title of target.recommendationTitles) {
    const key = normalizeTitle(title);
    if (recommendationIdByTitle.has(key)) {
      throw new Error(`Duplicate Game Insights drill recommendation mapping: ${title}`);
    }
    recommendationIdByTitle.set(key, target.drillId);
  }
}

export function getRecommendedDrillId(recommendedTitle: string): string | undefined {
  return recommendationIdByTitle.get(normalizeTitle(recommendedTitle));
}

export function findRecommendedDrill<T extends DrillEntry>(
  recommendedTitle: string,
  catalogDrills: readonly T[],
): T | undefined {
  const drillId = getRecommendedDrillId(recommendedTitle);
  return drillId ? catalogDrills.find((drill) => drill.id === drillId) : undefined;
}

export function dedupeRecommendedDrills<T extends { title: string }>(drills: readonly T[]): T[] {
  const seen = new Set<string>();
  return drills.filter((drill) => {
    const key = getRecommendedDrillId(drill.title) ?? normalizeTitle(drill.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
