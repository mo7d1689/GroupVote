export interface Group {
  id: number;
  color: string;
  defaultName: string;
}

export interface GroupDetails {
  name: string;
  emoji: string;
  photoUrl: string;
}

export const GROUP_COLORS = [
  "#86CDBB", // Group 1 Mint
  "#247eb1", // Group 2 Blue
  "#934798", // Group 3 Purple
  "#e5554d", // Group 4 Coral Red
  "#f8cd71", // Group 5 Golden Yellow
  "#f69c7a", // Group 6 Apricot Peach
  "#5c6ac4", // Group 7 Indigo Indigo
  "#47b3e8", // Group 8 Sky Blue
  "#329f5b", // Group 9 Emerald Green
  "#f26394"  // Group 10 Bright Rose Pink
];

export interface Vote {
  voterId: string;
  timestamp: number;
  ratings: Record<number, number>; // Maps group index (0-6) to rating (1-5)
}

export interface StatusResponse {
  storyNames: string[];
  groups?: GroupDetails[];
  votes: Vote[];
  revealState: boolean;
  appTitle?: string;
  appSubtitle?: string;
  appDescription?: string;
}
