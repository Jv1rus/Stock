import { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import {
    collection,
    doc,
    onSnapshot,
    setDoc,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    QueryConstraint
} from 'firebase/firestore';

export function useFirestoreCollection<T>(collectionName: string, queryConstraints: QueryConstraint[] = []) {
    const [data, setData] = useState<T[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    const userId = auth.currentUser?.uid;

    useEffect(() => {
        if (!userId) {
            setData([]);
            setLoading(false);
            return;
        }

        const q = query(collection(db, `users/${userId}/${collectionName}`), ...queryConstraints);

        const unsubscribe = onSnapshot(
            q,
            (snapshot) => {
                const results: T[] = snapshot.docs.map((doc) => ({
                    ...(doc.data() as T),
                    id: doc.id,
                }));
                setData(results);
                setLoading(false);
            },
            (err) => {
                setError(err);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [userId, collectionName, ...queryConstraints]);

    const addDocument = async (docData: Omit<T, 'id'>) => {
        if (!userId) throw new Error('User not authenticated');
        const colRef = collection(db, `users/${userId}/${collectionName}`);
        return await addDoc(colRef, docData);
    };

    const updateDocument = async (id: string, docData: Partial<T>) => {
        if (!userId) throw new Error('User not authenticated');
        const docRef = doc(db, `users/${userId}/${collectionName}`, id);
        return await updateDoc(docRef, docData as any);
    };

    const deleteDocument = async (id: string) => {
        if (!userId) throw new Error('User not authenticated');
        const docRef = doc(db, `users/${userId}/${collectionName}`, id);
        return await deleteDoc(docRef);
    };

    const deleteMultipleDocuments = async (ids: string[]) => {
        // In a real production app, we should use batched writes here, but calling delete in a loop is fine for now
        await Promise.all(ids.map(id => deleteDocument(id)));
    }

    return { data, loading, error, addDocument, updateDocument, deleteDocument, deleteMultipleDocuments };
}
