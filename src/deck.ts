import { ImageSourcePropType } from "react-native";

export type GameCard = {
  id: number;
  source: ImageSourcePropType;
};

/** The DJKL card back cover. */
export const CARD_BACK: ImageSourcePropType = require("../assets/Image/BACKCOVER.png");

/**
 * Card faces are the PNG files in /Image.
 * Add a new entry here whenever you add a new card image.
 */
export const CARDS: GameCard[] = [
  { id: 1, source: require("../assets/Image/POSITION.png") },
  { id: 2, source: require("../assets/Image/POSITION (2).png") },
  { id: 3, source: require("../assets/Image/POSITION (3).png") },
  { id: 4, source: require("../assets/Image/POSITION (4).png") },
  { id: 5, source: require("../assets/Image/POSITION (5).png") },
  { id: 6, source: require("../assets/Image/POSITION (6).png") },
  { id: 7, source: require("../assets/Image/POSITION (7).png") },
  { id: 8, source: require("../assets/Image/POSITION (8).png") },
  { id: 9, source: require("../assets/Image/POSITION (9).png") },
  { id: 10, source: require("../assets/Image/POSITION (10).png") },
  { id: 11, source: require("../assets/Image/POSITION (11).png") },
  { id: 12, source: require("../assets/Image/POSITION (12).png") },
  { id: 13, source: require("../assets/Image/POSITION (13).png") },
  { id: 14, source: require("../assets/Image/POSITION (14).png") },
  { id: 15, source: require("../assets/Image/POSITION (15).png") },
  { id: 16, source: require("../assets/Image/POSITION (16).png") },
  { id: 17, source: require("../assets/Image/POSITION (17).png") },
  { id: 18, source: require("../assets/Image/POSITION (18).png") },
  { id: 19, source: require("../assets/Image/POSITION (19).png") },
  { id: 20, source: require("../assets/Image/POSITION (20).png") },
];
