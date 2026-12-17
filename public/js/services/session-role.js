export function sessionRole(profile, verified) {
    if (profile.banned === true) throw new Error('Account suspended.');
    if (profile.role === 'student') {
        if (profile.status === 'pending') return 'pending';
        if (profile.status === 'approved') return verified ? 'student' : 'unverified';
    } else if (['admin', 'instructor', 'sub-teacher'].includes(profile.role)
        && profile.status === 'approved') {
        return profile.role;
    }
    throw new Error('Account is not approved. Contact the administrator.');
}
