const STORAGE_KEY = 'mathpal.activeStudent';

/** @returns {{ id: string, displayName: string, avatar: string, grade: number } | null} */
export function getActiveStudent() {
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : null;
}

/** @param {{ id: string, displayName: string, avatar: string, grade: number }} student */
export function setActiveStudent(student) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(student));
}

export function clearActiveStudent() {
  localStorage.removeItem(STORAGE_KEY);
}
