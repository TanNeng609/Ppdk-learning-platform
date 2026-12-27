import React from 'react';

/** Small flat icons that match the sticker artwork. All are decorative: the text beside them speaks. */
type IconProps = { className?: string };

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const Icon: React.FC<IconProps & { children: React.ReactNode }> = ({
  className = 'pk-icon',
  children,
}) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    {children}
  </svg>
);

const speaker = (
  <path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
);

export const SpeakerIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    {speaker}
    <path d="M16.5 9.2a4 4 0 0 1 0 5.6M19 6.6a7.6 7.6 0 0 1 0 10.8" {...line} />
  </Icon>
);

export const SpeakerOffIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    {speaker}
    <path d="m17 9.5 5 5m0-5-5 5" {...line} />
  </Icon>
);

export const LeafIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path d="M5 19C3 10 9 4 20 4c1 11-5 17-13 14" fill="currentColor" fillOpacity="0.25" />
    <path d="M7 18C3 10 9 4 20 4c1 11-6 17-13 14Zm0 0-3 3m3-3 7-8" {...line} />
  </Icon>
);

export const EyeIcon: React.FC<IconProps & { off?: boolean }> = ({ off, ...props }) => (
  <Icon {...props}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" {...line} />
    <circle cx="12" cy="12" r="3" fill="currentColor" />
    {off && <path d="M4 20 20 4" {...line} />}
  </Icon>
);

export const StarIcon: React.FC<IconProps> = (props) => (
  <Icon {...props}>
    <path
      d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"
      strokeWidth="2.5"
      strokeLinejoin="round"
      fill="currentColor"
      stroke="currentColor"
    />
  </Icon>
);

export const SunMark: React.FC<IconProps> = ({ className }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    <path
      d="M24 3v7m0 28v7M3 24h7m28 0h7M9.2 9.2l4.9 4.9m19.8 19.8 4.9 4.9m0-29.6-4.9 4.9M14.1 33.9l-4.9 4.9"
      stroke="#f7c948"
      strokeWidth="5"
      strokeLinecap="round"
    />
    <circle cx="24" cy="24" r="13" fill="#f7c948" />
    <circle cx="19.5" cy="23" r="1.9" fill="#422d35" />
    <circle cx="28.5" cy="23" r="1.9" fill="#422d35" />
    <path d="M20 27.5q4 4 8 0" fill="none" stroke="#422d35" strokeWidth="2" strokeLinecap="round" />
    <circle cx="16" cy="27" r="2" fill="#ff9086" />
    <circle cx="32" cy="27" r="2" fill="#ff9086" />
  </svg>
);
