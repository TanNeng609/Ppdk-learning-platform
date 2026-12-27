import React from 'react';
import { avatarTheme } from '../pages/visual-login/avatarTheme';
import { mediaUrl } from '../utils/mediaUrl';

/** The child's animal in its own colour. Decorative: the name is always written beside it. */
export const ChildAvatar: React.FC<{ avatarIconUrl: string }> = ({ avatarIconUrl }) => {
  const { fill, border } = avatarTheme(avatarIconUrl);
  return (
    <span className="ta-avatar" style={{ background: fill, borderColor: border }}>
      <img src={mediaUrl(avatarIconUrl)} alt="" />
    </span>
  );
};
