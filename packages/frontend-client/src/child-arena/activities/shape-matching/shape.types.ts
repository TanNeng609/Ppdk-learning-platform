export type ShapeKind = 'CIRCLE' | 'SQUARE' | 'TRIANGLE';

export interface ShapeOption {
  id: ShapeKind;
  label: string;
}

export interface ShapeMatchingContent {
  targetShape: ShapeKind;
  spokenInstruction: string;
  options: ShapeOption[];
}

export interface ShapeMatchingAnswer {
  selectedShape: ShapeKind;
}
