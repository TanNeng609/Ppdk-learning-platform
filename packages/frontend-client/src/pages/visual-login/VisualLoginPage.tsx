import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthUser, ChildAvatarDTO, SensoryPreference } from '@ppdk/database';
import { HttpClient } from '../../api-client/HttpClient';
import { BigButton } from '../../components/BigButton';
import { playPositiveChime, speakPrompt } from '../../utils/audio';
import { mediaUrl } from '../../utils/mediaUrl';
import { setSensoryPreference } from '../../utils/sensoryPref';
import { saveAuthSession } from './authSession';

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
    bgColor: '#fef9c3',
    borderColor: '#ca8a04',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <polygon
          points="32,6 39.5,22 57,24.5 44.5,36.5 47.5,54 32,45.5 16.5,54 19.5,36.5 7,24.5 24.5,22"
          fill="#facc15"
          stroke="#a16207"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    value: '2',
    label: 'Apple',
    bgColor: '#fee2e2',
    borderColor: '#dc2626',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <path
          d="M32 14 C32 8 38 6 42 8"
          fill="none"
          stroke="#15803d"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <ellipse cx="39" cy="13" rx="6" ry="3.5" fill="#22c55e" stroke="#15803d" strokeWidth="2" />
        <path
          d="M32 18 C22 15 12 24 14 38 C16 50 24 56 32 53 C40 56 48 50 50 38 C52 24 42 15 32 18 Z"
          fill="#ef4444"
          stroke="#991b1b"
          strokeWidth="3.5"
        />
      </svg>
    ),
  },
  {
    value: '3',
    label: 'Sun',
    bgColor: '#ffedd5',
    borderColor: '#ea580c',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <circle cx="32" cy="32" r="14" fill="#fb923c" stroke="#c2410c" strokeWidth="3.5" />
        <g stroke="#ea580c" strokeWidth="4" strokeLinecap="round">
          <line x1="32" y1="6" x2="32" y2="12" />
          <line x1="32" y1="52" x2="32" y2="58" />
          <line x1="6" y1="32" x2="12" y2="32" />
          <line x1="52" y1="32" x2="58" y2="32" />
          <line x1="13.5" y1="13.5" x2="18" y2="18" />
          <line x1="46" y1="46" x2="50.5" y2="50.5" />
          <line x1="50.5" y1="13.5" x2="46" y2="18" />
          <line x1="18" y1="46" x2="13.5" y2="50.5" />
        </g>
      </svg>
    ),
  },
  {
    value: '4',
    label: 'Heart',
    bgColor: '#fce7f3',
    borderColor: '#db2777',
    renderIcon: () => (
      <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
        <path
          d="M32 54 C18 44 10 35 10 24 C10 15.5 16.5 10 24 10 C28.5 10 30.8 12.5 32 15.5 C33.2 12.5 35.5 10 40 10 C47.5 10 54 15.5 54 24 C54 35 46 44 32 54 Z"
          fill="#ec4899"
          stroke="#9d174d"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

function getPinOption(value: string): PinPictureOption | undefined {
  return PIN_PICTURES.find((opt) => opt.value === value);
}

/**
 * Visual Login Page: Child avatar + 3-picture PIN pad, plus separate Teacher login form.
 * Owner: Saw Cheng Rui (SCR)
 */
export const VisualLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'CHILD' | 'TEACHER'>('CHILD');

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

  return (
    <main
      style={{
        padding: '24px 16px 48px',
        maxWidth: '880px',
        margin: '0 auto',
      }}
    >
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h1 style={{ margin: '0 0 12px', fontSize: '2rem', color: '#0f172a' }}>
          PPDK Learning Sign In
        </h1>
        <div
          role="group"
          aria-label="Choose login type"
          style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}
        >
          <BigButton
            type="button"
            variant={mode === 'CHILD' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'CHILD'}
            onClick={() => {
              setMode('CHILD');
              setTeacherError(null);
            }}
          >
            Student Login
          </BigButton>
          <BigButton
            type="button"
            variant={mode === 'TEACHER' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'TEACHER'}
            onClick={() => {
              setMode('TEACHER');
              setChildError(null);
            }}
          >
            Teacher Login
          </BigButton>
        </div>
      </div>

      {mode === 'CHILD' ? (
        <section
          aria-label="Student picture login"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '28px 24px',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
          }}
        >
          {!selectedChild ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '12px',
                  marginBottom: '24px',
                  flexWrap: 'wrap',
                }}
              >
                <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#0f172a' }}>
                  Tap Your Picture
                </h2>
                <BigButton
                  type="button"
                  variant="secondary"
                  aria-label="Play spoken instruction"
                  onClick={() => speakPrompt('Tap your picture to start!', true)}
                  style={{ padding: '12px 20px', fontSize: '1.1rem' }}
                >
                  🔊 Listen
                </BigButton>
              </div>

              {avatarsLoading && (
                <p style={{ textAlign: 'center', fontSize: '1.2rem', color: '#334155' }}>
                  Loading student pictures...
                </p>
              )}

              {avatarsError && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: '#fee2e2',
                    color: '#991b1b',
                    padding: '16px',
                    borderRadius: '16px',
                    textAlign: 'center',
                    marginBottom: '16px',
                  }}
                >
                  <p style={{ margin: '0 0 12px', fontWeight: 600 }}>{avatarsError}</p>
                  <BigButton type="button" onClick={() => void loadAvatars()}>
                    Try Again
                  </BigButton>
                </div>
              )}

              {!avatarsLoading && !avatarsError && avatars.length === 0 && (
                <p style={{ textAlign: 'center', fontSize: '1.2rem', color: '#334155' }}>
                  No student profiles found.
                </p>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '20px',
                }}
              >
                {avatars.map((child) => (
                  <button
                    key={child.userId}
                    type="button"
                    aria-label={`Select ${child.fullName}`}
                    onClick={() => handleSelectChild(child)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '12px',
                      minWidth: '140px',
                      minHeight: '170px',
                      padding: '16px',
                      borderRadius: '20px',
                      border: '3px solid #cbd5e1',
                      backgroundColor: '#f8fafc',
                      cursor: 'pointer',
                      color: '#0f172a',
                    }}
                  >
                    <img
                      src={mediaUrl(child.avatarIconUrl)}
                      alt=""
                      width={96}
                      height={96}
                      style={{ borderRadius: '16px', display: 'block' }}
                    />
                    <span style={{ fontSize: '1.35rem', fontWeight: 700 }}>{child.fullName}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  marginBottom: '20px',
                  flexWrap: 'wrap',
                }}
              >
                <BigButton
                  type="button"
                  variant="secondary"
                  onClick={handleBackToAvatars}
                  disabled={childSubmitting}
                >
                  ← Back
                </BigButton>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <img
                    src={mediaUrl(selectedChild.avatarIconUrl)}
                    alt=""
                    width={64}
                    height={64}
                    style={{ borderRadius: '14px' }}
                  />
                  <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#0f172a' }}>
                    {selectedChild.fullName}: Tap 3 Pictures
                  </h2>
                </div>

                <BigButton
                  type="button"
                  variant="secondary"
                  aria-label="Play PIN instruction"
                  onClick={() =>
                    speakPrompt(`Hello ${selectedChild.fullName}! Tap your 3 pictures.`, true)
                  }
                >
                  🔊 Listen
                </BigButton>
              </div>

              {/* 3-slot visual PIN progress */}
              <div
                aria-label={`Entered ${pinDigits.length} of ${PIN_LENGTH} pictures`}
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  gap: '20px',
                  marginBottom: '24px',
                }}
              >
                {[0, 1, 2].map((slotIndex) => {
                  const digit = pinDigits[slotIndex];
                  const chosen = digit ? getPinOption(digit) : undefined;
                  return (
                    <div
                      key={slotIndex}
                      data-testid={`pin-slot-${slotIndex}`}
                      style={{
                        width: '84px',
                        height: '84px',
                        borderRadius: '20px',
                        border: chosen ? `4px solid ${chosen.borderColor}` : '4px dashed #94a3b8',
                        backgroundColor: chosen ? chosen.bgColor : '#f8fafc',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {chosen ? chosen.renderIcon() : null}
                    </div>
                  );
                })}
              </div>

              {childError && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: '#fee2e2',
                    color: '#991b1b',
                    padding: '14px 18px',
                    borderRadius: '14px',
                    textAlign: 'center',
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    marginBottom: '20px',
                  }}
                >
                  {childError}
                </div>
              )}

              {/* 4-picture PIN pad */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '18px',
                  maxWidth: '680px',
                  margin: '0 auto 24px',
                }}
              >
                {PIN_PICTURES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-label={`${option.label} (${option.value})`}
                    disabled={childSubmitting}
                    onClick={() => handleTapPinPicture(option)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      minWidth: '120px',
                      minHeight: '120px',
                      padding: '16px',
                      borderRadius: '20px',
                      border: `4px solid ${option.borderColor}`,
                      backgroundColor: option.bgColor,
                      cursor: childSubmitting ? 'wait' : 'pointer',
                      color: '#0f172a',
                    }}
                  >
                    {option.renderIcon()}
                    <span style={{ fontSize: '1.2rem', fontWeight: 700 }}>{option.label}</span>
                  </button>
                ))}
              </div>

              <div style={{ textAlign: 'center' }}>
                <BigButton
                  type="button"
                  variant="secondary"
                  disabled={childSubmitting || pinDigits.length === 0}
                  onClick={() => {
                    setPinDigits([]);
                    setChildError(null);
                  }}
                >
                  Clear Pictures
                </BigButton>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section
          aria-label="Teacher login form"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            padding: '32px 28px',
            maxWidth: '480px',
            margin: '0 auto',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.08)',
          }}
        >
          <h2 style={{ margin: '0 0 20px', fontSize: '1.6rem', color: '#0f172a' }}>
            Teacher Sign In
          </h2>

          {teacherError && (
            <div
              role="alert"
              style={{
                backgroundColor: '#fee2e2',
                color: '#991b1b',
                padding: '12px 16px',
                borderRadius: '12px',
                fontWeight: 600,
                marginBottom: '16px',
              }}
            >
              {teacherError}
            </div>
          )}

          <form
            onSubmit={(e) => void handleTeacherSubmit(e)}
            style={{ display: 'grid', gap: '18px' }}
          >
            <div style={{ display: 'grid', gap: '6px' }}>
              <label htmlFor="teacher-email" style={{ fontWeight: 700, color: '#0f172a' }}>
                Email
              </label>
              <input
                id="teacher-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="aisyah@ppdk.edu.my"
                style={{
                  minHeight: '52px',
                  padding: '12px 14px',
                  fontSize: '1.05rem',
                  borderRadius: '12px',
                  border: '2px solid #94a3b8',
                  color: '#0f172a',
                }}
              />
            </div>

            <div style={{ display: 'grid', gap: '6px' }}>
              <label htmlFor="teacher-password" style={{ fontWeight: 700, color: '#0f172a' }}>
                Password
              </label>
              <input
                id="teacher-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  minHeight: '52px',
                  padding: '12px 14px',
                  fontSize: '1.05rem',
                  borderRadius: '12px',
                  border: '2px solid #94a3b8',
                  color: '#0f172a',
                }}
              />
            </div>

            <BigButton
              type="submit"
              disabled={teacherSubmitting}
              style={{ width: '100%', marginTop: '4px' }}
            >
              {teacherSubmitting ? 'Signing In...' : 'Sign In'}
            </BigButton>
          </form>
        </section>
      )}
    </main>
  );
};
