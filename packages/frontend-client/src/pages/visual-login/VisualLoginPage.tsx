import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthUser, ChildAvatarDTO, SensoryPreference } from '@ppdk/database';
import { HttpClient } from '../../api-client/HttpClient';
import { EyeIcon, SpeakerIcon } from '../../components/icons';
import { playPositiveChime, speakPrompt } from '../../utils/audio';
import { mediaUrl } from '../../utils/mediaUrl';
import { setSensoryPreference } from '../../utils/sensoryPref';
import { saveAuthSession, saveAvatar } from './authSession';
import { avatarTheme } from './avatarTheme';
import { isTeacherLogin } from './loginMode';
import './login.css';

interface TeacherLoginResponse {
  token: string;
  user: AuthUser;
}

interface ChildLoginResponse {
  token: string;
  user: AuthUser;
  sensoryPref: SensoryPreference;
}

interface PinPictureOption {
  value: string;
  label: string;
  bgColor: string;
  borderColor: string;
  renderIcon: () => React.ReactNode;
}

const PIN_LENGTH = 3;

const PIN_PICTURES: PinPictureOption[] = [
  {
    value: '1',
    label: 'Star',
    bgColor: '#FEF0C7',
    borderColor: '#E6B84C',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <path
          d="m32 10 7 14 15 2-11 11 3 15-14-7-14 7 3-15L10 26l15-2z"
          fill="#ffce36"
          stroke="#ffce36"
          strokeWidth="8"
          strokeLinejoin="round"
        />
        <path d="M23 20q2-5 6-7" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: '2',
    label: 'Apple',
    bgColor: '#FDE1DD',
    borderColor: '#E8978C',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <path d="M32 19q0-8-4-12" fill="none" stroke="#835125" strokeWidth="4" strokeLinecap="round" />
        <path d="M33 14q0-10 15-10-2 10-15 10" fill="#51ab59" />
        <path d="M32 18C8 8 8 58 32 56 56 58 56 8 32 18" fill="#ff5a51" />
        <path d="M18 32q1-7 6-9" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: '3',
    label: 'Sun',
    bgColor: '#FDE4D2',
    borderColor: '#E09160',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <path
          d="M32 5v8m0 38v8M5 32h8m38 0h8M13 13l6 6m26 26 6 6m0-38-6 6M19 45l-6 6"
          stroke="#f28a3c"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="32" cy="32" r="15" fill="#ffab2e" />
        <path d="M23 29q2-5 6-6" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    value: '4',
    label: 'Heart',
    bgColor: '#FBE2EC',
    borderColor: '#DC8EAD',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
        <path d="M32 56C-6 32 14-2 32 16 50-2 70 32 32 56" fill="#ef6f93" />
        <path d="M16 25q1-7 7-9" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
  },
];

/** A smiling sun over an open book, in the same style as the children's stickers. */
const WelcomeArt: React.FC = () => (
  <svg viewBox="0 0 220 170" aria-hidden="true">
    <path
      d="M110 8v14M50 34l10 10m110-10-10 10M28 90h14m136 0h14"
      stroke="#f7c948"
      strokeWidth="10"
      strokeLinecap="round"
    />
    <circle cx="110" cy="82" r="46" fill="#f7c948" />
    <path d="M78 66q7-14 20-18" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth="6" strokeLinecap="round" />
    <ellipse cx="94" cy="78" rx="5" ry="6.5" fill="#422d35" />
    <ellipse cx="126" cy="78" rx="5" ry="6.5" fill="#422d35" />
    <ellipse cx="84" cy="90" rx="7" ry="4" fill="#ff9086" />
    <ellipse cx="136" cy="90" rx="7" ry="4" fill="#ff9086" />
    <path d="M102 90q8 9 16 0" fill="none" stroke="#422d35" strokeWidth="4" strokeLinecap="round" />
    <path d="M18 112q52-20 92 4 40-24 92-4v44q-52-16-92 6-40-22-92-6z" fill="#1f6358" />
    <path d="M26 106q48-18 84 6v42q-36-20-84-6z" fill="#fff" />
    <path d="M194 106q-48-18-84 6v42q36-20 84-6z" fill="#f3ece2" />
    <path
      d="M42 118q26-6 50 4m-50 12q26-6 50 4m36-16q24-10 50-4m-50 20q24-10 50-4"
      fill="none"
      stroke="#78bfb3"
      strokeWidth="5"
      strokeLinecap="round"
    />
  </svg>
);

function getPinOption(value: string): PinPictureOption | undefined {
  return PIN_PICTURES.find((opt) => opt.value === value);
}

/**
 * Visual Login Page: Child avatar + 3-picture PIN pad, plus separate Teacher login form.
 * Owner: Saw Cheng Rui (SCR)
 */
export const VisualLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const teacherMode = isTeacherLogin(useLocation().search);

  // Child login state
  const [avatars, setAvatars] = useState<ChildAvatarDTO[]>([]);
  const [avatarsLoading, setAvatarsLoading] = useState<boolean>(true);
  const [avatarsError, setAvatarsError] = useState<string | null>(null);
  const [selectedChild, setSelectedChild] = useState<ChildAvatarDTO | null>(null);
  const [pinDigits, setPinDigits] = useState<string[]>([]);
  const [childSubmitting, setChildSubmitting] = useState<boolean>(false);
  const [childError, setChildError] = useState<string | null>(null);

  // Teacher login state
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [teacherSubmitting, setTeacherSubmitting] = useState<boolean>(false);
  const [teacherError, setTeacherError] = useState<string | null>(null);

  const loadAvatars = useCallback(async () => {
    setAvatarsLoading(true);
    setAvatarsError(null);
    try {
      const data = await HttpClient.get<{ children: ChildAvatarDTO[] }>('/auth/avatars');
      setAvatars(data.children ?? []);
    } catch {
      setAvatarsError(
        'Could not load student pictures. Please check your connection and try again.',
      );
    } finally {
      setAvatarsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAvatars();
  }, [loadAvatars]);

  // Old messages should not be waiting when someone switches between the two screens.
  useEffect(() => {
    setChildError(null);
    setTeacherError(null);
    setShowPassword(false);
  }, [teacherMode]);

  const handleSelectChild = (child: ChildAvatarDTO) => {
    setSelectedChild(child);
    setPinDigits([]);
    setChildError(null);
    speakPrompt(`Hello ${child.fullName}! Tap your 3 pictures.`, true);
  };

  const handleBackToAvatars = () => {
    setSelectedChild(null);
    setPinDigits([]);
    setChildError(null);
  };

  const submitChildPin = async (child: ChildAvatarDTO, digits: string[]) => {
    setChildSubmitting(true);
    setChildError(null);
    const pin = digits.join('-');

    try {
      const res = await HttpClient.post<ChildLoginResponse>('/auth/child/login', {
        avatarId: child.userId,
        pin,
      });
      saveAuthSession(res.token, res.user);
      saveAvatar(res.user.id, child.avatarIconUrl);
      setSensoryPreference(res.sensoryPref);
      playPositiveChime(res.sensoryPref.soundOn);
      navigate('/child', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('423')) {
        const lockedMsg = 'Too many tries. Please wait 5 minutes and try again.';
        setChildError(lockedMsg);
        speakPrompt(lockedMsg, true);
      } else if (msg.includes('401')) {
        const retryMsg = 'That picture pattern did not match. Try again!';
        setChildError(retryMsg);
        speakPrompt(retryMsg, true);
      } else {
        setChildError('Could not sign in right now. Please try again.');
      }
      setPinDigits([]);
    } finally {
      setChildSubmitting(false);
    }
  };

  const handleTapPinPicture = (option: PinPictureOption) => {
    if (!selectedChild || childSubmitting || pinDigits.length >= PIN_LENGTH) return;
    playPositiveChime(true);
    const nextDigits = [...pinDigits, option.value];
    setPinDigits(nextDigits);
    setChildError(null);

    if (nextDigits.length === PIN_LENGTH) {
      void submitChildPin(selectedChild, nextDigits);
    }
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherError(null);
    setTeacherSubmitting(true);

    try {
      const res = await HttpClient.post<TeacherLoginResponse>('/auth/teacher/login', {
        email: email.trim(),
        password,
      });
      saveAuthSession(res.token, res.user);
      navigate('/teacher', { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('401')) {
        setTeacherError('Invalid email or password');
      } else {
        setTeacherError('Could not sign in right now. Please try again.');
      }
    } finally {
      setTeacherSubmitting(false);
    }
  };

  if (teacherMode) {
    return (
      <main className="login">
        <section aria-label="Teacher login form" className="teacher">
          <div className="teacher__welcome">
            <WelcomeArt />
            <p className="pk-title">Welcome back!</p>
            <p>Check daily progress and learning tasks for your class.</p>
          </div>

          <div className="teacher__form">
            <h1 className="pk-title">Teacher Sign In</h1>

            {teacherError && (
              <div role="alert" className="pk-alert">
                {teacherError}
              </div>
            )}

            <form onSubmit={(e) => void handleTeacherSubmit(e)}>
              <div className="field">
                <label htmlFor="teacher-email">Email</label>
                <input
                  id="teacher-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aisyah@ppdk.edu.my"
                />
              </div>

              <div className="field">
                <label htmlFor="teacher-password">Password</label>
                <div className="field__box">
                  <input
                    id="teacher-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="field__eye"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((shown) => !shown)}
                  >
                    <EyeIcon off={showPassword} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="pk-block pk-btn pk-btn--teal"
                disabled={teacherSubmitting}
              >
                {teacherSubmitting ? 'Signing In...' : 'Sign In'}
              </button>
            </form>
          </div>
        </section>
      </main>
    );
  }

  if (!selectedChild) {
    return (
      <main className="login">
        <section aria-label="Student picture login">
          <div className="login__intro">
            <h1 className="pk-title">Hi! Who’s learning today?</h1>
            <button
              type="button"
              className="pk-block pk-btn pk-btn--honey"
              aria-label="Listen: play spoken instruction"
              onClick={() => speakPrompt('Tap your picture to start!', true)}
            >
              <SpeakerIcon /> Listen
            </button>
          </div>

          {avatarsLoading && <p className="login__note">Loading student pictures...</p>}

          {avatarsError && (
            <div role="alert" className="pk-alert">
              <p>{avatarsError}</p>
              <button
                type="button"
                className="pk-block pk-btn"
                onClick={() => void loadAvatars()}
              >
                Try Again
              </button>
            </div>
          )}

          {!avatarsLoading && !avatarsError && avatars.length === 0 && (
            <p className="login__note">No student profiles found.</p>
          )}

          <div className="kids">
            {avatars.map((child) => {
              const { fill, border } = avatarTheme(child.avatarIconUrl);
              return (
                <button
                  key={child.userId}
                  type="button"
                  className="pk-block kid"
                  aria-label={`Select ${child.fullName}`}
                  onClick={() => handleSelectChild(child)}
                  style={{ backgroundColor: fill, borderColor: border }}
                >
                  <img src={mediaUrl(child.avatarIconUrl)} alt="" width={140} height={140} />
                  <span>{child.fullName}</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="login">
      <section aria-label="Student picture login">
        <div className="pin__top">
          <button
            type="button"
            className="pk-block pk-btn pk-btn--plain"
            onClick={handleBackToAvatars}
            disabled={childSubmitting}
          >
            ← Back
          </button>

          <div className="pin__who">
            <img src={mediaUrl(selectedChild.avatarIconUrl)} alt="" width={76} height={76} />
            <h1 className="pk-title">{selectedChild.fullName}: Tap 3 Pictures</h1>
          </div>

          <button
            type="button"
            className="pk-block pk-btn pk-btn--honey"
            aria-label="Listen: play PIN instruction"
            onClick={() =>
              speakPrompt(`Hello ${selectedChild.fullName}! Tap your 3 pictures.`, true)
            }
          >
            <SpeakerIcon /> Listen
          </button>
        </div>

        {/* 3-slot visual PIN progress */}
        <div
          role="group"
          aria-label={`Entered ${pinDigits.length} of ${PIN_LENGTH} pictures`}
          className="pin__slots"
        >
          {[0, 1, 2].map((slotIndex) => {
            const digit = pinDigits[slotIndex];
            const chosen = digit ? getPinOption(digit) : undefined;
            return (
              <div
                key={slotIndex}
                data-testid={`pin-slot-${slotIndex}`}
                className="pin__slot"
                style={
                  chosen && {
                    border: `3px solid ${chosen.borderColor}`,
                    backgroundColor: chosen.bgColor,
                  }
                }
              >
                {chosen?.renderIcon()}
              </div>
            );
          })}
        </div>

        {childError && (
          <div role="alert" className="pk-alert">
            {childError}
          </div>
        )}

        {/* 4-picture PIN pad */}
        <div className="pin__pad">
          {PIN_PICTURES.map((option) => (
            <button
              key={option.value}
              type="button"
              className="pk-block pin__key"
              aria-label={`${option.label} (${option.value})`}
              disabled={childSubmitting}
              onClick={() => handleTapPinPicture(option)}
              style={{ backgroundColor: option.bgColor, borderColor: option.borderColor }}
            >
              {option.renderIcon()}
              <span>{option.label}</span>
            </button>
          ))}
        </div>

        <div className="pin__clear">
          <button
            type="button"
            className="pk-block pk-btn pk-btn--plain"
            disabled={childSubmitting || pinDigits.length === 0}
            onClick={() => {
              setPinDigits([]);
              setChildError(null);
            }}
          >
            Clear Pictures
          </button>
        </div>
      </section>
    </main>
  );
};
