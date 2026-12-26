export interface SocialOption {
  id: string;
  label: string;
  imageUrl: string;
}

export interface SocialActivityContent {
  spokenInstruction: string;
  targetEmotion?: string;
  options: SocialOption[];
  correctOptionId: string;
}

export interface SocialAnswer {
  selectedOptionId: string;
}
