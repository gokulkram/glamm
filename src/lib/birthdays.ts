/** Days from today until this year's (or next year's, if already passed) birthday, 0 = today. */
export function daysUntilNextBirthday(dateOfBirth: string): number {
  const dob = new Date(dateOfBirth);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let next = new Date(today.getFullYear(), dob.getMonth(), dob.getDate());
  next.setHours(0, 0, 0, 0);
  if (next.getTime() < today.getTime()) {
    next = new Date(today.getFullYear() + 1, dob.getMonth(), dob.getDate());
  }

  return Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatBirthdayDate(dateOfBirth: string): string {
  const dob = new Date(dateOfBirth);
  return dob.toLocaleDateString("en-IN", { month: "long", day: "numeric" });
}
