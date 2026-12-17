export function allowedYears(profile, years) {
  if (profile?.role === 'admin') return years;
  if (!['instructor','sub-teacher'].includes(profile?.role) || !Array.isArray(profile.assignedBatches)) return [];
  return years.filter(year => profile.assignedBatches.includes(year));
}

export function publicRosterEntry(student) {
  if (student.role !== 'student' || student.status !== 'approved' || student.banned === true) return null;
  return { fullName: String(student.fullName || ''), registrationNo: String(student.registrationNo ?? '') };
}

export function checkStudent(data, registration = false) {
  const limits = {fullName:120,school:150,hometown:100,guardianName:120,guardianRelation:60,guardianContact:32};
  if (registration) Object.assign(limits,{stream:80,district:80,nic:32});
  if (typeof data.fullName !== 'string' || !data.fullName.trim()) throw new Error('Enter a full name.');
  for (const [key,limit] of Object.entries(limits)) {
    const value = data[key] === undefined ? '' : data[key];
    if (typeof value !== 'string' || [...value].length > limit || /[<>]/.test(value))
      throw new Error('Check ' + key + '. Use plain text up to ' + limit + ' characters.');
  }
  if (registration && (!/^[0-9]{4}$/.test(data.alYear) ||
    typeof data.registrationNo !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9 ./_-]{0,39}$/.test(data.registrationNo)))
    throw new Error('Choose a year and enter a valid registration number (up to 40 characters).');
}

export function secureURL(raw) {
  if (typeof raw !== 'string' || !/^https:\/\//i.test(raw) || /[\x00-\x20<>"'\\]/.test(raw)) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return url.href;
  } catch { return ''; }
}
