"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.onResultSubmitted = exports.getAllResults = exports.getLeaderboard = exports.submitResult = exports.startTest = exports.registerParticipant = exports.initializeSession = void 0;
const functions = __importStar(require("firebase-functions"));
const admin = __importStar(require("firebase-admin"));
const cors_1 = __importDefault(require("cors"));
admin.initializeApp();
const db = admin.firestore();
const corsHandler = (0, cors_1.default)({ origin: true });
// Firestore Collections
const PARTICIPANTS_COL = 'participants';
const SESSIONS_COL = 'sessions';
const RESULTS_COL = 'results';
// Sentence Generator
class SentenceGenerator {
    constructor() {
        this.easySentences = [
            "The quick brown fox jumps over the lazy dog.",
            "Programming is fun and challenging at the same time.",
            "Learning to code opens up new opportunities.",
            "Practice makes perfect in typing and coding.",
            "The sun shines brightly in the clear blue sky.",
            "Hard work beats talent when talent doesn't work hard.",
            "Success is the sum of small efforts repeated daily.",
            "The only way to do great work is to love what you do.",
            "Innovation distinguishes between a leader and a follower.",
            "Your time is limited, so don't waste it living someone else's life."
        ];
        this.mediumSentences = [
            "Algorithmic thinking is essential for problem solving in computer science.",
            "JavaScript frameworks have revolutionized web development practices.",
            "Data structures and algorithms form the foundation of programming.",
            "Cloud computing has transformed how we deploy applications.",
            "Artificial intelligence is changing the landscape of technology.",
            "Cybersecurity has become crucial in our digital world.",
            "Mobile applications require careful design and development.",
            "Database management systems organize and store data efficiently.",
            "Network protocols enable communication between different systems.",
            "Software engineering principles ensure quality and maintainability."
        ];
        this.hardSentences = [
            "The phenomenological approach to computational linguistics requires multidisciplinary expertise.",
            "Quantum superposition principles challenge classical computational paradigms significantly.",
            "Multithreaded asynchronous programming necessitates careful synchronization mechanisms.",
            "Heterogeneous distributed systems demand sophisticated coordination algorithms.",
            "Probabilistic graphical models enable reasoning under uncertainty conditions.",
            "Cryptographic protocols ensure secure communication over insecure channels.",
            "Computational complexity theory classifies problems based on their inherent difficulty.",
            "Bioinformatics algorithms analyze large-scale biological data efficiently.",
            "Machine learning models require extensive training and validation processes.",
            "Blockchain technology provides decentralized and tamper-resistant ledgers."
        ];
    }
    getRandomSentence() {
        const random = Math.random();
        if (random < 0.4) {
            return this.easySentences[Math.floor(Math.random() * this.easySentences.length)];
        }
        else if (random < 0.7) {
            return this.mediumSentences[Math.floor(Math.random() * this.mediumSentences.length)];
        }
        else {
            return this.hardSentences[Math.floor(Math.random() * this.hardSentences.length)];
        }
    }
}
const sentenceGenerator = new SentenceGenerator();
// Utility function to generate IDs
function generateId() {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
}
// CORS handler wrapper
const handleCors = (handler) => (req, res) => {
    corsHandler(req, res, () => {
        handler(req, res);
    });
};
// Initialize Session
exports.initializeSession = functions.https.onRequest(handleCors(async (req, res) => {
    try {
        const defaultSession = {
            status: 'waiting',
            startTime: null,
            duration: 60,
            focusLossThreshold: 3,
            currentParticipants: []
        };
        await db.collection(SESSIONS_COL).doc('current').set(defaultSession);
        res.json({ message: 'Session initialized successfully' });
    }
    catch (error) {
        console.error('Initialize session error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Register Participant
exports.registerParticipant = functions.https.onRequest(handleCors(async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
    }
    try {
        const { name, rollNo, college } = req.body;
        if (!name || !rollNo || !college) {
            res.status(400).json({ error: 'Missing required fields: name, rollNo, college' });
            return;
        }
        // Check if roll number already exists
        const existingParticipant = await db.collection(PARTICIPANTS_COL)
            .where('rollNo', '==', rollNo)
            .get();
        if (!existingParticipant.empty) {
            res.status(400).json({ error: 'Roll number already registered' });
            return;
        }
        // Get current session
        const sessionSnapshot = await db.collection(SESSIONS_COL).doc('current').get();
        if (!sessionSnapshot.exists) {
            res.status(500).json({ error: 'Session not initialized. Please contact admin.' });
            return;
        }
        const session = sessionSnapshot.data();
        if (session.status !== 'waiting') {
            res.status(400).json({ error: 'Registration closed. Test has already started.' });
            return;
        }
        // Create participant
        const participantId = generateId();
        const sessionToken = generateId();
        const participant = {
            id: participantId,
            name: name.trim(),
            rollNo: rollNo.trim(),
            college: college.trim(),
            sessionToken,
            joinedAt: admin.firestore.Timestamp.now(),
            ipAddress: req.ip || '0.0.0.0',
            focusLossCount: 0,
            assignedSentence: sentenceGenerator.getRandomSentence()
        };
        // Save participant
        await db.collection(PARTICIPANTS_COL).doc(participantId).set(participant);
        // Update session participants
        await db.collection(SESSIONS_COL).doc('current').update({
            currentParticipants: admin.firestore.FieldValue.arrayUnion(participantId)
        });
        res.json({
            participantId,
            sessionToken,
            testStatus: session.status,
            message: 'Registration successful'
        });
    }
    catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Start Test (Admin)
exports.startTest = functions.https.onRequest(handleCors(async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
    }
    try {
        const sessionRef = db.collection(SESSIONS_COL).doc('current');
        await sessionRef.update({
            status: 'active',
            startTime: admin.firestore.Timestamp.now()
        });
        // Notify all participants via Firestore
        await db.collection('notifications').doc('testStart').set({
            type: 'testStarted',
            timestamp: admin.firestore.Timestamp.now(),
            message: 'Test has started!'
        });
        res.json({
            message: 'Test started successfully',
            startTime: admin.firestore.Timestamp.now()
        });
    }
    catch (error) {
        console.error('Start test error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Submit Result
exports.submitResult = functions.https.onRequest(handleCors(async (req, res) => {
    if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
    }
    try {
        const { participantId, sessionToken, result } = req.body;
        if (!participantId || !sessionToken || !result) {
            res.status(400).json({ error: 'Missing required fields' });
            return;
        }
        // Verify session token
        const participantDoc = await db.collection(PARTICIPANTS_COL).doc(participantId).get();
        if (!participantDoc.exists) {
            res.status(404).json({ error: 'Participant not found' });
            return;
        }
        const participant = participantDoc.data();
        if (participant.sessionToken !== sessionToken) {
            res.status(401).json({ error: 'Invalid session token' });
            return;
        }
        // Check if already submitted
        const existingResult = await db.collection(RESULTS_COL)
            .where('participantId', '==', participantId)
            .get();
        if (!existingResult.empty) {
            res.status(400).json({ error: 'Result already submitted' });
            return;
        }
        // Save result
        const resultId = generateId();
        const typingResult = Object.assign(Object.assign({}, result), { participantId, participantName: participant.name, participantRollNo: participant.rollNo, participantCollege: participant.college, completedAt: admin.firestore.Timestamp.now() });
        await db.collection(RESULTS_COL).doc(resultId).set(typingResult);
        res.json({
            success: true,
            resultId,
            message: 'Result submitted successfully'
        });
    }
    catch (error) {
        console.error('Submit result error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Get Leaderboard
exports.getLeaderboard = functions.https.onRequest(handleCors(async (req, res) => {
    try {
        const resultsSnapshot = await db.collection(RESULTS_COL)
            .orderBy('wpm', 'desc')
            .limit(10)
            .get();
        const leaderboard = resultsSnapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                name: data.participantName,
                rollNo: data.participantRollNo,
                college: data.participantCollege,
                wpm: data.wpm,
                accuracy: data.accuracy,
                charactersTyped: data.charactersTyped,
                mistakes: data.mistakes,
                completionTime: data.completionTime
            };
        });
        res.json(leaderboard);
    }
    catch (error) {
        console.error('Leaderboard error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Get All Results (Admin)
exports.getAllResults = functions.https.onRequest(handleCors(async (req, res) => {
    try {
        const resultsSnapshot = await db.collection(RESULTS_COL)
            .orderBy('wpm', 'desc')
            .get();
        const results = resultsSnapshot.docs.map((doc) => doc.data());
        res.json(results);
    }
    catch (error) {
        console.error('Get all results error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}));
// Firestore Trigger: Update leaderboard when new result is added
exports.onResultSubmitted = functions.firestore
    .document(`${RESULTS_COL}/{resultId}`)
    .onCreate(async (snapshot, context) => {
    try {
        const resultsSnapshot = await db.collection(RESULTS_COL)
            .orderBy('wpm', 'desc')
            .limit(10)
            .get();
        const leaderboard = resultsSnapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                name: data.participantName,
                rollNo: data.participantRollNo,
                college: data.participantCollege,
                wpm: data.wpm,
                accuracy: data.accuracy,
                charactersTyped: data.charactersTyped
            };
        });
        await db.collection('leaderboard').doc('current').set({
            rankings: leaderboard,
            updatedAt: admin.firestore.Timestamp.now()
        });
    }
    catch (error) {
        console.error('Leaderboard update error:', error);
    }
});
//# sourceMappingURL=index.js.map