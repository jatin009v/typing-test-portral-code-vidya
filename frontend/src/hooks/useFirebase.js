import { useState, useEffect } from 'react';
import { db, functions } from '../firebase/config';
import { 
  doc, 
  getDoc, 
  onSnapshot, 
  collection,
  query,
  orderBy,
  limit,
  where,
  getDocs
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';

export const useFirebase = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [session, setSession] = useState(null);

  // Register participant
  const registerParticipant = async (participantData) => {
    const registerFunction = httpsCallable(functions, 'registerParticipant');
    const result = await registerFunction(participantData);
    return result.data;
  };

  // Get assigned sentence
  const getAssignedSentence = async (participantId) => {
    const participantDoc = await getDoc(doc(db, 'participants', participantId));
    const data = participantDoc.data();
    return data?.assignedSentence || 'Loading sentence...';
  };

  // Submit typing result
  const submitTypingResult = async (participantId, sessionToken, result) => {
    const submitFunction = httpsCallable(functions, 'submitResult');
    const response = await submitFunction({
      participantId,
      sessionToken,
      result
    });
    return response.data;
  };

  // Listen for test start
  const listenToTestStart = (callback) => {
    const unsubscribe = onSnapshot(doc(db, 'notifications', 'testStart'), (doc) => {
      if (doc.exists() && doc.data().type === 'testStarted') {
        callback();
      }
    });
    return unsubscribe;
  };

  // Start test (Admin)
  const startTest = async () => {
    const startFunction = httpsCallable(functions, 'startTest');
    const result = await startFunction();
    return result.data;
  };

  // Get all results (Admin)
  const getAllResults = async () => {
    const resultsFunction = httpsCallable(functions, 'getAllResults');
    const result = await resultsFunction();
    return result.data;
  };

  // Get leaderboard
  const getLeaderboardData = async () => {
    const leaderboardFunction = httpsCallable(functions, 'getLeaderboard');
    const result = await leaderboardFunction();
    return result.data;
  };

  // Real-time leaderboard
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'leaderboard', 'current'), (doc) => {
      if (doc.exists()) {
        setLeaderboard(doc.data().rankings || []);
      }
    });
    return unsubscribe;
  }, []);

  // Real-time participants
  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'participants'), (snapshot) => {
      const participantsData = snapshot.docs.map(doc => doc.data());
      setParticipants(participantsData);
    });
    return unsubscribe;
  }, []);

  // Real-time session
  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'sessions', 'current'), (doc) => {
      if (doc.exists()) {
        setSession(doc.data());
      }
    });
    return unsubscribe;
  }, []);

  return {
    registerParticipant,
    getAssignedSentence,
    submitTypingResult,
    listenToTestStart,
    startTest,
    getAllResults,
    getLeaderboardData,
    leaderboard,
    participants,
    session
  };
};