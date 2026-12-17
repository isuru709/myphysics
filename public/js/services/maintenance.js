export let maintenance = null;

function flag(db) {
    return db.collection('system').doc('maintenance');
}

export function readMode(snapshot) {
    if (!snapshot.exists) return false;
    const value = snapshot.data().enabled;
    if (typeof value !== 'boolean') throw new Error('Invalid maintenance setting.');
    return value;
}

// Only a server-confirmed value can open the app. Keep listening after a timeout.
export function monitorMaintenance(db, changed, timeoutMs = 12000) {
    return new Promise(resolve => {
        let initial = true;
        const timer = setTimeout(() => publish(null), timeoutMs);
        function publish(value) {
            clearTimeout(timer);
            const previous = maintenance;
            maintenance = value;
            if (initial) {
                initial = false;
                resolve();
            } else if (value !== previous) {
                changed(value, previous);
            }
        }
        flag(db).onSnapshot({ includeMetadataChanges: true }, snapshot => {
            if (snapshot.metadata.hasPendingWrites || snapshot.metadata.fromCache) return;
            let value;
            try { value = readMode(snapshot); }
            catch { value = null; }
            publish(value);
        }, () => publish(null));
    });
}

export function changeMaintenance(db, expected) {
    const ref = flag(db);
    return db.runTransaction(async tx => {
        if (readMode(await tx.get(ref)) !== expected) return false;
        tx.set(ref, { enabled: !expected });
        return true;
    });
}
