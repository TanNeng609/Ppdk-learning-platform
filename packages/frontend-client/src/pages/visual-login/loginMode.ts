/** The teacher form lives on the same /login route, so the header and the page share this. */
export const TEACHER_LOGIN_PATH = '/login?as=teacher';

export function isTeacherLogin(search: string): boolean {
  return new URLSearchParams(search).get('as') === 'teacher';
}
