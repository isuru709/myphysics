// ================================================
// Auth Module - Physics LMS
// ================================================
import { auth, db } from './firebase-config.js';
import { store } from './store.js';
import { router } from './router.js';
import { showToast } from './utils.js';

// ── Hardcoded Admin Credentials ──
const ADMIN_EMAIL = 'myphysicslanka@gmail.com';
const ADMIN_PASSWORD = 'Myphysics@155';

function getAdminProfile(user) {
    return {
        uid: user.uid,
        role: 'admin',
        status: 'approved',
        email: ADMIN_EMAIL,
        fullName: 'Super Admin',
    };
}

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
        // For all other errors (user-not-found, etc.), silently succeed
        // so we don't reveal account existence.
    }
}

// Login with email and password
export async function login(email, password) {
    try {
        let cred;

        // Check if this is the hardcoded admin
        if (email.toLowerCase() === ADMIN_EMAIL) {
            // Try sign in first; if user doesn't exist, auto-create
            try {
                cred = await auth.signInWithEmailAndPassword(email, password);
            } catch (signInError) {
                // Only auto-create if user truly doesn't exist
                if (signInError.code === 'auth/user-not-found') {
                    console.log('Admin account not found, creating...');
                    cred = await auth.createUserWithEmailAndPassword(email, password);
                } else {
                    throw signInError;
                }
            }

            // Ensure admin doc exists in Firestore (non-blocking)
            let adminData = { role: 'admin', status: 'approved', fullName: 'Super Admin', email: ADMIN_EMAIL };
            try {
                const adminDoc = await db.collection('users').doc(cred.user.uid).get();
                if (adminDoc.exists) {
                    adminData = { ...adminData, ...adminDoc.data() };
                } else {
                    await db.collection('users').doc(cred.user.uid).set({
                        role: 'admin', status: 'approved',
                        email: ADMIN_EMAIL, fullName: 'Super Admin',
                        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                    });
                }
            } catch (firestoreErr) {
                console.warn('Firestore admin doc write failed (check rules):', firestoreErr.message);
                // Continue anyway — admin can still login with hardcoded profile
            }
            const profile = { uid: cred.user.uid, ...adminData };
            store.set('user', cred.user);
            store.set('userProfile', profile);
            store.set('role', 'admin');
            return profile;
        }

        // Non-admin login
        cred = await auth.signInWithEmailAndPassword(email, password);
        const profile = await getUserProfile(cred.user.uid);

        if (!profile) {
            // No users doc — check pendingRegistrations
            const pendingDoc = await db.collection('pendingRegistrations').doc(cred.user.uid).get();
            if (pendingDoc.exists) {
                if (cred.user.emailVerified) {
                    // Email verified — promote to real profile
                    const promoted = await promotePendingRegistration(cred.user);
                    store.set('user', cred.user);
                    store.set('userProfile', promoted);
                    store.set('role', 'pending');
                    return { ...promoted, role: 'pending' };
                } else {
                    // Not yet verified
                    store.set('user', cred.user);
                    store.set('userProfile', { uid: cred.user.uid, ...pendingDoc.data() });
                    store.set('role', 'unverified');
                    return { uid: cred.user.uid, ...pendingDoc.data(), role: 'unverified' };
                }
            }
            await auth.signOut();
            throw new Error('Account not found in system.');
        }
        if (profile.role === 'student' && profile.banned === true) {
            // Banned student — sign out immediately
            await auth.signOut();
            store.set('userProfile', profile);
            store.set('role', 'banned');
            throw new Error('Your account has been temporarily suspended. Please contact your instructor or admin.');
        }
        if (profile.role === 'student' && profile.status !== 'approved') {
            store.set('user', cred.user);
            store.set('userProfile', profile);
            store.set('role', 'pending');
            return { ...profile, role: 'pending' };
        }

        // Email verification check — only for students
        if (profile.role === 'student' && !cred.user.emailVerified) {
            store.set('user', cred.user);
            store.set('userProfile', profile);
            store.set('role', 'unverified');
            return { ...profile, role: 'unverified' };
        }

        store.set('user', cred.user);
        store.set('userProfile', profile);
        store.set('role', profile.role);
        return profile;
    } catch (error) {
        console.error('Login error:', error.code, error.message);
        const messages = {
            'auth/user-not-found': 'No account found with this email.',
            'auth/wrong-password': 'Incorrect password.',
            'auth/invalid-email': 'Invalid email address.',
            'auth/too-many-requests': 'Too many attempts. Try again later.',
            'auth/invalid-credential': 'Invalid email or password.',
        };
        throw new Error(messages[error.code] || error.message);
    }
}

// Register a new student (deferred profile — only creates pendingRegistrations doc)
export async function registerStudent(data, password) {
    try {
        const cred = await auth.createUserWithEmailAndPassword(data.email, password);

        // Send verification email
        try {
            await cred.user.sendEmailVerification();
        } catch (verifyErr) {
            console.warn('Failed to send verification email:', verifyErr.message);
        }

        // Store registration data in temporary collection (NOT users/)
        await db.collection('pendingRegistrations').doc(cred.user.uid).set({
            email: data.email,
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

        // Keep user signed in for verify-email page
        store.set('user', cred.user);
        store.set('userProfile', { uid: cred.user.uid, email: data.email, fullName: data.fullName });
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
    const pendingDoc = await db.collection('pendingRegistrations').doc(user.uid).get();
    if (!pendingDoc.exists) throw new Error('No pending registration found.');

    const data = pendingDoc.data();
    const profile = {
        role: 'student',
        status: 'pending',
        email: data.email,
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

    // Create real user profile
    await db.collection('users').doc(user.uid).set(profile);
    // Delete temp doc
    await db.collection('pendingRegistrations').doc(user.uid).delete();

    return { uid: user.uid, ...profile };
}

// Make promotePendingRegistration available for verify-email page
export { promotePendingRegistration };

// Cancel registration — self-delete Auth account + pending doc (free plan safe)
export async function cancelRegistration() {
    const user = auth.currentUser;
    if (!user) throw new Error('No user signed in.');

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

// Register an instructor (admin only)
export async function registerInstructor(email, password, name, canEditMarks = false) {
    try {
        const adminUser = auth.currentUser;
        const adminEmail = store.get('userProfile')?.email;

        const cred = await auth.createUserWithEmailAndPassword(email, password);
        await db.collection('users').doc(cred.user.uid).set({
            role: 'instructor',
            status: 'approved',
            email: email,
            fullName: name,
            canEditMarks: !!canEditMarks,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        });

        await auth.signOut();
        return { success: true, message: 'Instructor registered. You may need to re-login.' };
    } catch (error) {
        throw error;
    }
}

// Get user profile from Firestore
export async function getUserProfile(uid) {
    const doc = await db.collection('users').doc(uid).get();
    if (doc.exists) {
        return { uid, ...doc.data() };
    }
    return null;
}

// Update student profile (no photo upload — Storage requires paid plan)
export async function updateStudentProfile(uid, updates) {
    try {
        await db.collection('users').doc(uid).update(updates);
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
    await auth.signOut();
    store.reset();
    router.navigate('/login');
}

// Auth state listener
export function initAuthListener() {
    return new Promise((resolve) => {
        auth.onAuthStateChanged(async (user) => {
            if (user) {
                // Check hardcoded admin
                if (user.email?.toLowerCase() === ADMIN_EMAIL) {
                    let adminData = { role: 'admin', status: 'approved', fullName: 'Super Admin', email: ADMIN_EMAIL };
                    try {
                        const adminDoc = await db.collection('users').doc(user.uid).get();
                        if (adminDoc.exists) adminData = { ...adminData, ...adminDoc.data() };
                    } catch (e) { console.warn('Firestore read failed for admin:', e.message); }
                    const profile = { uid: user.uid, ...adminData };
                    store.set('user', user);
                    store.set('userProfile', profile);
                    store.set('role', 'admin');
                    const savedBatch = localStorage.getItem('selectedBatch');
                    if (savedBatch) store.set('selectedBatch', savedBatch);
                } else {
                    const profile = await getUserProfile(user.uid);
                    if (profile && (profile.role !== 'student' || profile.status === 'approved')) {
                        // Banned check — FIRST, before anything else
                        if (profile.role === 'student' && profile.banned === true) {
                            await auth.signOut();
                            store.set('userProfile', profile);
                            store.set('role', 'banned');
                        // Email verification check
                        } else if (profile.role === 'student' && !user.emailVerified) {
                            store.set('user', user);
                            store.set('userProfile', profile);
                            store.set('role', 'unverified');
                        } else {
                            store.set('user', user);
                            store.set('userProfile', profile);
                            store.set('role', profile.role);
                            const savedBatch = localStorage.getItem('selectedBatch');
                            if (savedBatch) store.set('selectedBatch', savedBatch);
                        }
                    } else if (profile && profile.role === 'student' && profile.status === 'pending') {
                        store.set('user', user);
                        store.set('userProfile', profile);
                        store.set('role', 'pending');
                    } else if (!profile) {
                        // No users doc — check pendingRegistrations
                        try {
                            const pendingDoc = await db.collection('pendingRegistrations').doc(user.uid).get();
                            if (pendingDoc.exists) {
                                if (user.emailVerified) {
                                    const promoted = await promotePendingRegistration(user);
                                    store.set('user', user);
                                    store.set('userProfile', promoted);
                                    store.set('role', 'pending');
                                } else {
                                    store.set('user', user);
                                    store.set('userProfile', { uid: user.uid, ...pendingDoc.data() });
                                    store.set('role', 'unverified');
                                }
                            }
                            // If neither exists, user is orphaned — do nothing, loading screen clears
                        } catch (e) {
                            console.warn('Failed to check pendingRegistrations:', e.message);
                        }
                    }
                }
            }
            store.set('loading', false);
            resolve();
        });
    });
}
