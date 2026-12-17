// ================================================
// Firebase Configuration - Physics LMS
// ================================================
// INSTRUCTIONS: Replace the placeholder values below with your Firebase project config.
// You can find these in Firebase Console → Project Settings → General → Your apps → Web app

const firebaseConfig = {
    apiKey: "AIzaSyCO9fnEd5KTJo6Dmjt5h06SDuiUAhkAdsw",
    authDomain: "myphysicss.firebaseapp.com",
    projectId: "myphysicss",
    storageBucket: "myphysicss.firebasestorage.app",
    messagingSenderId: "837896518474",
    appId: "1:837896518474:web:0c066720ad51872a90dfb3",
    measurementId: "G-GB9JFJ92MJ"
};

firebase.initializeApp(firebaseConfig);

export const auth = firebase.auth();
export const db = firebase.firestore();
export const storage = firebase.storage();

// Keep new Firestore reads in memory. Remove data from previously cached sessions
// before the first read. Older open tabs can prevent clearing the legacy cache.
export const cacheReady = db.clearPersistence().catch(error => {
    if (error.code === 'unimplemented') return;
    throw new Error('Close all other MyPhysics tabs and reload to clear old offline data.');
});
