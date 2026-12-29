export interface NumeracyActivityContent {
  spokenInstruction: string;
  /** Name of a picture in assets/flashcards-svg, for example "star". */
  objectIcon: string;
  count: number;
  choices: number[];
}

export interface NumeracyAnswer {
  selectedCount: number;
}
