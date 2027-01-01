export const colors = {
  navy: "#142C3B",
  teal: "#087E8B",
  aqua: "#48C6CE",
  amber: "#F39B35",
  offWhite: "#F4F7F8",
  slate: "#526675",
  lightGrey: "#DCE5E8",
  white: "#FFFFFF",
  green: "#237A4B",
  red: "#A43B32",
};

export const categories = [
  { slug: "blocked-drainage", name: "Blocked drainage" },
  { slug: "flooding", name: "Flooding" },
  { slug: "structural-damage", name: "Structural damage" },
  { slug: "incomplete-infrastructure", name: "Incomplete drainage infrastructure" },
  { slug: "culvert-problems", name: "Culvert problems" },
  { slug: "standing-water", name: "Standing water" },
  { slug: "erosion", name: "Erosion around drainage structures" },
  { slug: "other", name: "Other drainage-related observations" },
] as const;
