import { allowedYears, checkStudent } from './services/access.js';
// ================================================
// Auth Module - Physics LMS
// ================================================
import { auth, db } from './firebase-config.js';
import { store } from './store.js';
import { router } from './router.js';
import { sessionRole } from './services/session-role.js';

// ── Shared Email Functions ──

// Send verification email to the currently signed-in user
export async function sendVerificationEmail() {
    const user = auth.currentUser;
    if (!user) throw new Error('No user is signed in.');
    await user.sendEmailVerification();
}

// Send password reset email
export async function sendPasswordReset(email) {
    try {
        await auth.sendPasswordResetEmail(email);
    } catch (error) {
        // Only surface invalid-email format errors.
        // For security, do NOT reveal whether an account exists.
        if (error.code === 'auth/invalid-email') {
            throw new Error('Please enter a valid email address.');
        }
        if(error.code==='auth/network-request-failed')throw Error('Check your connection and retry.');
        // Avoid disclosing whether a user exists.
        // so we don't reveal account existence.
    }
}

let unsubscribe;
function stopWatching() {
    unsubscribe?.();
    unsubscribe = undefined;
}

function watchAccess(user, profile) {
    stopWatching();
    const current = () => auth.currentUser?.uid === user.uid && store.get('user')?.uid === user.uid;
    const end = () => {
        if (!current()) return;
        stopWatching();
        store.reset();
        document.getElementById('app')?.replaceChildren();
        auth.signOut().catch(() => {}).finally(() => router.navigate('/login'));
    };
    unsubscribe = db.collection('users').doc(user.uid).onSnapshot({includeMetadataChanges:true}, snap => {
        if (!current() || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        if (!snap.exists) return end();
        const next = snap.data();
        try { sessionRole(next, user.emailVerified); } catch { return end(); }
        if (JSON.stringify(next.assignedBatches) !== JSON.stringify(profile.assignedBatches) || ['role','status','alYear','canEditMarks','canPostVideos'].some(k => next[k] !== profile[k])) {
            stopWatching();
            document.getElementById('app')?.replaceChildren();
            history.replaceState({}, '', location.pathname + '#/login');
            location.reload();
        }
    }, end);
}

export async function finishVerification(user) {
    await user.reload();
    if (!user.emailVerified || auth.currentUser?.uid !== user.uid) return false;
    await user.getIdToken(true);
    const profile = await startSession(user);
    router.navigate(profile.role === 'pending' ? '/pending' :
        profile.role === 'student' ? '/student/dashboard' : '/batch-select');
    return true;
}

// Resolve the same UID-bound profile for sign-in and page restoration.
async function startSession(user) {
    let profile = await getUserProfile(user.uid);
    let role;
    if (!profile) {
        const pending = await db.collection('pendingRegistrations').doc(user.uid).get({ source: 'server' });
        if (!pending.exists) throw new Error('No account profile. Ask the administrator to check your UID.');
        if (user.emailVerified) {
            profile = await promotePendingRegistration(user);
            role = 'pending';
        } else {
            profile = { email: user.email, fullName: pending.data().fullName, uid: user.uid };
            role = 'unverified';
        }
    } else {
        role = sessionRole(profile, user.emailVerified);
    }
    if (auth.currentUser?.uid !== user.uid) throw new Error('Session changed. Sign in again.');
    store.set('user', user);
    store.set('userProfile', profile);
    store.set('role', role);
    store.set('selectedBatch', role === 'student' ? profile.alYear :
        allowedYears(profile, [sessionStorage.getItem('selectedBatch')])[0] || null);
    if (profile.role) watchAccess(user, profile);
    return { ...profile, role };
}

export async function login(email, password) {
    let user;
    try {
        ({ user } = await auth.signInWithEmailAndPassword(email.trim(), password));
        return await startSession(user);
    } catch (error) {
        if (user && auth.currentUser?.uid === user.uid) {
            store.reset();
            await auth.signOut();
        }
        if (error.code === 'auth/too-many-requests') throw new Error('Too many attempts. Try again later.');
        if (error.code) throw new Error('Sign-in failed. Check your credentials and connection.');
        throw error;
    }
}

// Register a new student (deferred profile — only creates pendingRegistrations doc)
export async function registerStudent(data, password) {
    try {
        checkStudent(data,true);
        const cred = await auth.createUserWithEmailAndPassword(data.email.trim(), password);

        try {
            // Store registration data in temporary collection (NOT users/)
            await db.collection('pendingRegistrations').doc(cred.user.uid).set({
                email: cred.user.email,
                fullName: data.fullName,
                alYear: data.alYear,
                stream: data.stream,
                district: data.district,
                registrationNo: data.registrationNo,
                nic: data.nic,
                school: data.school,
                hometown: data.hometown,
                guardianName: data.guardianName,
                guardianRelation: data.guardianRelation,
                guardianContact: data.guardianContact,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            });
        } catch (error) {
            // Only remove the just-created account after a definitive rejection.
            if (error.code === 'permission-denied') await cred.user.delete().catch(() => {});
            await auth.signOut();
            throw error;
        }
        // Send verification email
        try {
            await cred.user.sendEmailVerification();
        } catch (verifyErr) {
            console.warn('Failed to send verification email:', verifyErr.message);
        }

        // Keep user signed in for verify-email page
        store.set('user', cred.user);
        store.set('userProfile', { uid: cred.user.uid, email: cred.user.email, fullName: data.fullName });
        store.set('role', 'unverified');
        return true;
    } catch (error) {
        if (error.code === 'auth/email-already-in-use') {
            throw new Error('An account with this email already exists.');
        }
        throw error;
    }
}

// Promote a verified pending registration to a real user profile
async function promotePendingRegistration(user) {
    if (!user.emailVerified || auth.currentUser?.uid !== user.uid) throw new Error('Verify your email first.');
    await user.getIdToken(true);
    const pendingDoc = await db.collection('pendingRegistrations').doc(user.uid).get();
    if (!pendingDoc.exists) throw new Error('No pending registration found.');

    const data = pendingDoc.data();
    const profile = {
        role: 'student',
        status: 'pending',
        email: user.email,
        fullName: data.fullName,
        alYear: data.alYear,
        stream: data.stream,
        district: data.district,
        registrationNo: data.registrationNo,
        nic: data.nic,
        school: data.school,
        hometown: data.hometown,
        guardianName: data.guardianName,
        guardianRelation: data.guardianRelation,
        guardianContact: data.guardianContact,
        profilePhotoUrl: '',
        createdAt: data.createdAt || firebase.firestore.FieldValue.serverTimestamp(),
    };

    const batch = db.batch();
    batch.set(db.collection('users').doc(user.uid), profile);
    batch.delete(pendingDoc.ref);
    await batch.commit();

    return { uid: user.uid, ...profile };
}

// Make promotePendingRegistration available for verify-email page
export { promotePendingRegistration };

// Cancel registration — self-delete Auth account + pending doc (free plan safe)
export async function cancelRegistration() {
    const user = auth.currentUser;
    if (!user) throw new Error('No user signed in.');

    if (await getUserProfile(user.uid)) throw new Error('This registration has already been processed.');
    // Delete pending registration doc
    try {
        await db.collection('pendingRegistrations').doc(user.uid).delete();
    } catch (err) {
        console.warn('Failed to delete pending doc:', err.message);
    }

    // Self-delete Auth account (allowed on free plan)
    await user.delete();
    store.reset();
}

// A separate, memory-only Auth instance keeps Firestore on the administrator session.
export async function registerStaff(email, password, name, role, canEditMarks = false) {
    const adminUid = auth.currentUser?.uid;
    if (!adminUid || store.get('role') !== 'admin' || !['instructor', 'sub-teacher'].includes(role)) {
        throw new Error('Administrator access required.');
    }
    const secondary = firebase.initializeApp(firebase.app().options, 'staff-' + crypto.randomUUID());
    try {
        const staffAuth = secondary.auth();
        await staffAuth.setPersistence(firebase.auth.Auth.Persistence.NONE);
        const { user } = await staffAuth.createUserWithEmailAndPassword(email.trim(), password);
        try {
            if (auth.currentUser?.uid !== adminUid) throw new Error('Administrator session changed.');
            await db.collection('users').doc(user.uid).set({
                role, status: 'approved', banned: false, assignedBatches: [],
                email: user.email, fullName: name.trim(),
                canEditMarks: role === 'instructor' && canEditMarks === true,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            });
        } catch (error) {
            try { await user.delete(); }
            catch { throw new Error('Profile setup failed. Check Firebase Authentication for an incomplete account.'); }
            throw error;
        }
    } finally {
        await secondary.delete();
    }
}

// Get user profile from Firestore
export async function getUserProfile(uid) {
    const doc = await db.collection('users').doc(uid).get({ source: 'server' });
    if (doc.exists) {
        return { ...doc.data(), uid };
    }
    return null;
}

// Update student profile (no photo upload — Storage requires paid plan)
export async function updateStudentProfile(uid, updates) {
    try {
        checkStudent(updates);
        const current = store.get('userProfile');
        const changes = db.batch();
        changes.update(db.collection('users').doc(uid), updates);
        if (current?.role === 'student' && current.status === 'approved') {
            changes.set(db.collection('batches').doc(current.alYear).collection('roster').doc(uid), {
                fullName: updates.fullName, registrationNo: String(current.registrationNo)
            });
        }
        await changes.commit();
        // Refresh store
        const profile = await getUserProfile(uid);
        store.set('userProfile', profile);
        return profile;
    } catch (error) {
        throw new Error('Failed to update profile: ' + error.message);
    }
}

// Change password
export async function changePassword(currentPassword, newPassword) {
    try {
        const user = auth.currentUser;
        // Re-authenticate
        const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
        await user.reauthenticateWithCredential(credential);
        await user.updatePassword(newPassword);
    } catch (error) {
        const messages = {
            'auth/wrong-password': 'Current password is incorrect.',
            'auth/weak-password': 'New password is too weak (min 6 characters).',
        };
        throw new Error(messages[error.code] || error.message);
    }
}

// Logout
export async function logout() {
    stopWatching();
    sessionStorage.removeItem('selectedBatch');
    await auth.signOut();
    store.reset();
    router.navigate('/login');
}

// Login and registration own subsequent sign-ins. Restore only the initial session.
export async function initAuthListener() {
    localStorage.removeItem('selectedBatch');
    await auth.setPersistence(firebase.auth.Auth.Persistence.SESSION);
    return new Promise(resolve => {
        let initial = true;
        auth.onAuthStateChanged(async user => {
            if (!initial) {
                const old = store.get('user');
                if (!user || (old && old.uid !== user.uid)) {
                    sessionStorage.removeItem('selectedBatch');
                    stopWatching();
                    store.reset();
                    if (old) {
                        document.getElementById('app')?.replaceChildren();
                        router.navigate('/login');
                    }
                }
                return;
            }
            if (!user) store.reset();
            initial = false;
            try {
                if (user) await startSession(user);
            } catch {
                store.reset();
                if (user && auth.currentUser?.uid === user.uid) await auth.signOut().catch(() => {});
            } finally {
                store.set('loading', false);
                resolve();
            }
        });
    });
}
