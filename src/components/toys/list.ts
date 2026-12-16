export const TOYS = [
  { id: "swarm", title: "Swarm", note: "Thousands of grains make your word. Push through them.", hint: "Move to scatter the grains. Click for a blast. Type a new word." },
  { id: "fabric", title: "Fabric", note: "A cloth you can grab, swing and rip.", hint: "Drag to pull the cloth. Pull hard and it rips. Or switch to Cut." },
  { id: "jelly", title: "Jelly", note: "Wobbly creatures to drop, squash and fling.", hint: "Click empty space to drop one. Grab, swing and throw them." },
] as const;

export type ToyId = (typeof TOYS)[number]["id"];
