/**
 * ============================================================================
 * EXAMSHIELD LAN - REALTIME PROCTORING & SOCKET.IO ENGINE
 * ============================================================================
 * Handles live candidate telemetry:
 * - student_join       : Authenticated room subscription
 * - save_answer        : Real-time atomic answer persistence
 * - question_view      : Real-time question navigation & heatmap telemetry
 * - toggle_review      : Question review bookmarking
 * - heartbeat          : Dynamic timer & navigation synchronization
 * - focus_lost         : Anti-cheating tripwire (Alt+Tab, window blur, minimize)
 * - teacher_join       : Authenticated teacher room subscription
 * - disconnect         : Offline candidate status broadcast
 * ============================================================================
 */

const db = require('../database');
const { isValidAdminToken } = require('../middleware/auth');
const { formatLocalTime } = require('../utils/dateUtils');

function verifyStudentSocket(socket, sessionId, studentToken) {
  if (!sessionId) return null;
  const session = db.getSessionById(sessionId);
  if (!session) return null;
  if (socket.sessionId && socket.sessionId !== sessionId) return null;
  if (session.auth_token) {
    const token = studentToken || socket.studentToken;
    if (!token || token !== session.auth_token) return null;
  }
  return session;
}

function setupProctoringSocket(io) {
  // Batch high-frequency telemetry writes every 2.5s to reduce SQLite disk I/O under 100-200+ students
  const pendingHeartbeats = new Map(); // sessionId -> remainingSeconds
  const pendingQuestions = new Map();  // sessionId -> { questionId, questionTimes }

  const flushTimer = setInterval(() => {
    if (pendingHeartbeats.size === 0 && pendingQuestions.size === 0) return;
    try {
      const flushTx = db.db.transaction(() => {
        for (const [sid, rem] of pendingHeartbeats.entries()) {
          db.updateHeartbeat(sid, rem);
        }
        for (const [sid, qData] of pendingQuestions.entries()) {
          if (qData.questionId !== undefined && qData.questionId !== null) {
            db.updateStudentCurrentQuestion(sid, qData.questionId);
          }
          if (qData.questionTimes) {
            db.updateStudentQuestionTimes(sid, qData.questionTimes);
          }
        }
      });
      flushTx();
    } catch (err) {
      console.error('[Telemetry Batch Flush Error]', err.message);
    } finally {
      pendingHeartbeats.clear();
      pendingQuestions.clear();
    }
  }, 2500);
  if (flushTimer.unref) flushTimer.unref();

  io.on('connection', (socket) => {

    // Candidate joins exam room with cryptographic session token validation
    socket.on('student_join', ({ sessionId, studentName, studentToken }) => {
      const session = verifyStudentSocket(socket, sessionId, studentToken);
      if (!session) {
        socket.emit('auth_error', { error: 'Unauthorized: Invalid session or token' });
        return;
      }

      socket.join(`student_${sessionId}`);
      if (session.batch_code) {
        socket.join(`batch_${session.batch_code}`);
      }
      socket.sessionId = sessionId;
      socket.studentName = studentName || session.student_name;
      socket.batchCode = session.batch_code;
      socket.studentToken = studentToken || session.auth_token;

      io.to('teacher').emit('student_online', {
        sessionId,
        studentName: socket.studentName,
        batch_code: session.batch_code,
        is_waiting: !!session.is_waiting
      });
    });

    // Real-time answer auto-save with cross-session hijack protection
    socket.on('save_answer', ({ sessionId, questionId, answers, studentToken }) => {
      if (questionId === undefined) return;
      const session = verifyStudentSocket(socket, sessionId, studentToken);
      if (!session || session.status === 'submitted') return;

      if (!socket.sessionId) {
        socket.sessionId = sessionId;
        socket.studentName = session.student_name;
        socket.studentToken = session.auth_token;
      }

      const updatedAnswers = db.saveAnswer(sessionId, questionId, answers);
      if (updatedAnswers) {
        const answeredCount = Object.keys(updatedAnswers).length;
        io.to('teacher').emit('student_progress_update', {
          sessionId,
          answeredCount,
          questionId: Number(questionId),
          batchCode: session.batch_code || 'BATCH-01'
        });
        socket.emit('answer_saved_ack', { questionId, success: true, answeredCount });
      }
    });

    // Real-time candidate question navigation / active focus tracking for Heatmap
    socket.on('question_view', ({ sessionId, questionId, studentToken, questionTimes }) => {
      if (!sessionId || questionId === undefined || questionId === null) return;

      const session = db.getSessionById(sessionId);
      if (!session || session.status === 'submitted') return;

      if (socket.sessionId && socket.sessionId !== sessionId) return;

      if (session.auth_token) {
        const token = studentToken || socket.studentToken;
        if (token && token !== session.auth_token) return;
      }

      pendingQuestions.set(sessionId, {
        questionId,
        questionTimes: (questionTimes && typeof questionTimes === 'object') ? questionTimes : null
      });

      io.to('teacher').emit('student_focus_question', {
        sessionId,
        questionId: Number(questionId),
        studentName: session.student_name,
        batchCode: session.batch_code || 'BATCH-01'
      });
    });

    // Question bookmarking for review
    socket.on('toggle_review', ({ sessionId, questionId, isMarked, studentToken }) => {
      const session = verifyStudentSocket(socket, sessionId, studentToken);
      if (!session || session.status === 'submitted') return;
      const marks = db.toggleMarkForReview(sessionId, questionId, isMarked);
      socket.emit('review_toggled_ack', { questionId, marks });
    });

    // Heartbeat and remaining timer sync with automatic active question reconciliation
    socket.on('heartbeat', ({ sessionId, remainingSeconds, currentQuestionId, studentToken }) => {
      const session = verifyStudentSocket(socket, sessionId, studentToken);
      if (!session || session.status === 'submitted') return;
      const exam = db.getExamById(session.exam_id) || db.getActiveExam();
      const maxAllowedSec = ((exam ? Number(exam.duration_minutes || 60) : 60) * 60) + 3600;
      const safeRemaining = Math.max(0, Math.min(Number(remainingSeconds) || 0, maxAllowedSec));
      pendingHeartbeats.set(sessionId, safeRemaining);
      if (currentQuestionId !== undefined && currentQuestionId !== null) {
        const prev = pendingQuestions.get(sessionId) || {};
        pendingQuestions.set(sessionId, { ...prev, questionId: currentQuestionId });
      }
      io.to('teacher').emit('student_heartbeat_update', {
        sessionId,
        remainingSeconds: safeRemaining,
        currentQuestionId: (currentQuestionId !== undefined && currentQuestionId !== null) ? Number(currentQuestionId) : undefined
      });
    });

    // Anti-Cheating: Window blur / Alt+Tab focus loss event
    socket.on('focus_lost', ({ sessionId, studentName, reason, studentToken }) => {
      const session = verifyStudentSocket(socket, sessionId, studentToken);
      if (!session || session.status === 'submitted') return;

      const timestamp = formatLocalTime(new Date());
      const violationReason = reason || 'Focus lost (window blur, Alt+Tab, or minimized)';

      const frozen = db.freezeStudentSession(sessionId, violationReason);
      db.addAuditLog(studentName, 'FOCUS_LOST', violationReason);

      // 1. Emit Red Alert to all connected Teacher Dashboards with complete violation telemetry
      io.to('teacher').emit('red_alert', {
        sessionId,
        studentName,
        reason: violationReason,
        timestamp,
        remainingSeconds: frozen ? frozen.remaining_seconds : 0,
        violations_count: frozen ? frozen.violations_count : 1,
        violations_history: frozen ? frozen.violations_history : []
      });

      // 2. Lock candidate screen with violation telemetry
      io.to(`student_${sessionId}`).emit('exam_frozen', {
        reason: violationReason,
        timestamp,
        violations_count: frozen ? frozen.violations_count : 1,
        violations_history: frozen ? frozen.violations_history : []
      });
    });

    // Teacher joins dashboard control room
    socket.on('teacher_join', (data) => {
      const token = data && data.token;
      if (isValidAdminToken(token)) {
        socket.join('teacher');
        socket.emit('teacher_auth_success');
      } else {
        socket.emit('teacher_auth_failed', { error: 'Invalid Security PIN or expired session' });
      }
    });

    // Disconnect telemetry
    socket.on('disconnect', () => {
      if (socket.sessionId) {
        io.to('teacher').emit('student_disconnected', {
          sessionId: socket.sessionId,
          studentName: socket.studentName
        });
      }
    });
  });
}

module.exports = { setupProctoringSocket };
