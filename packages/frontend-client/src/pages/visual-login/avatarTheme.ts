/** Pastel card colours for each avatar animal, so any child with that picture gets them. */
const AVATAR_THEMES: Record<string, { fill: string; border: string }> = {
  cat: { fill: '#FEF0C7', border: '#E6B84C' },
  lion: { fill: '#FDE4D2', border: '#E09160' },
  owl: { fill: '#E8E3FA', border: '#A494DE' },
  rabbit: { fill: '#FBE2EC', border: '#DC8EAD' },
  panda: { fill: '#DFF3E8', border: '#75B896' },
};

export function avatarTheme(avatarIconUrl: string): { fill: string; border: string } {
  const animal = avatarIconUrl.split('/').pop()?.split('.')[0] ?? '';
  return AVATAR_THEMES[animal] ?? { fill: '#FFFFFF', border: '#E8DDD0' };
}
