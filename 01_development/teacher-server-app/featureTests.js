const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const db = require('./src/database');
db.initDb();

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✔ PASS : ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✘ FAIL : ${name}\n    ${err.message}`);
    failed++;
  }
}

async function testAsync(name, fn) {
  try {
    await fn();
    console.log(`  ✔ PASS : ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✘ FAIL : ${name}\n    ${err.message}`);
    failed++;
  }
}

async function run() {
  console.log('==============================================================================');
  console.log('   🛡️  ExamShield LAN - New Components & Feature Test Suite');
  console.log('==============================================================================\n');

  const exam = db.getActiveExam();
  assert(exam && exam.id, 'Active exam must exist');

  // 1. Question Bank CRUD
  console.log('▶ [FEATURE SUITE 1] Question Bank Edit, Delete & Rename');
  const testTopic = `TestTopic_${Date.now()}`;
  const renamedTopic = `${testTopic}_Renamed`;

  db.insertQuestions(exam.id, [{
    topic: testTopic,
    question_number: 1,
    question_text: 'Original Question?',
    question_html: '<p>Original Question?</p>',
    options: [{ key: 'opt_0', letter: 'A', text: 'One' }, { key: 'opt_1', letter: 'B', text: 'Two' }],
    correct_keys: ['opt_0'],
    correct_answers: ['A'],
    is_multiple_choice: false
  }]);

  const inserted = db.getQuestionsPreview(exam.id, testTopic);
  test('insertQuestions + getQuestionsPreview returns inserted question', () => {
    assert.strictEqual(inserted.length, 1);
    assert.strictEqual(inserted[0].question_text, 'Original Question?');
  });

  const qId = inserted[0].id;

  test('getQuestionById returns exact question', () => {
    const q = db.getQuestionById(qId);
    assert(q);
    assert.strictEqual(q.id, qId);
  });

  test('updateQuestion updates text, options, and correct answer', () => {
    db.updateQuestion(qId, {
      topic: testTopic,
      question_text: 'Updated Question?',
      question_html: '<p>Updated Question?</p>',
      options_json: JSON.stringify([{ key: 'opt_0', letter: 'A', text: 'Alpha' }, { key: 'opt_1', letter: 'B', text: 'Beta' }]),
      correct_answers_json: JSON.stringify(['opt_1']),
      is_multiple_choice: false
    });
    const updated = db.getQuestionById(qId);
    assert.strictEqual(updated.question_text, 'Updated Question?');
    assert.deepStrictEqual(JSON.parse(updated.correct_answers_json), ['opt_1']);
  });

  test('renameTopic renames all questions in the topic', () => {
    const res = db.renameTopic(exam.id, testTopic, renamedTopic);
    assert.strictEqual(res.changes, 1);
    assert.strictEqual(db.getQuestionsPreview(exam.id, testTopic).length, 0);
    assert.strictEqual(db.getQuestionsPreview(exam.id, renamedTopic).length, 1);
  });

  test('deleteQuestionById removes the question', () => {
    db.deleteQuestionById(qId);
    assert.strictEqual(db.getQuestionById(qId), undefined);
  });

  // 2. 6-Digit Recovery PIN
  console.log('\n▶ [FEATURE SUITE 2] 6-Digit Recovery PIN Persistence');
  const sid = `feat_s_${Date.now()}`;
  test('createStudentSession stores and retrieves 6-digit recovery_pin', () => {
    db.createStudentSession({
      id: sid,
      exam_id: exam.id,
      student_name: 'Feature Test Student',
      batch_code: 'BATCH-01',
      exam_set: 'Set A',
      assigned_questions: [],
      status: 'in_progress',
      remaining_seconds: 1800,
      recovery_pin: '654321'
    });
    const s = db.getSessionById(sid);
    assert(s);
    assert.strictEqual(s.recovery_pin, '654321');
  });

  // 3. Auto-Backup & Rotation
  console.log('\n▶ [FEATURE SUITE 3] Auto-Backup & 10-File Rotation');
  const tmpBackupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'examshield_autobackup_'));
  await testAsync('runAutoBackup creates a valid SQLite snapshot when active session exists', async () => {
    const dest = await db.runAutoBackup(tmpBackupDir, 2);
    assert(dest && fs.existsSync(dest), 'Auto-backup file should exist');
    const status = db.getAutoBackupStatus(tmpBackupDir);
    assert.strictEqual(status.backup_count, 1);
    assert(status.latest_backup && status.latest_backup.size_bytes > 0);
  });

  // Clean up test session & temp backup dir
  db.db.prepare('DELETE FROM student_sessions WHERE id = ?').run(sid);
  fs.rmSync(tmpBackupDir, { recursive: true, force: true });

  // 4. Printable Student Scorecard UI & Print CSS
  console.log('\n▶ [FEATURE SUITE 4] Printable Student Scorecard (Print / PDF)');
  const studentHtml = fs.readFileSync(path.join(__dirname, 'src', 'public', 'index.html'), 'utf8');
  test('Student portal includes @media print A4 layout and #printableScorecard', () => {
    assert(studentHtml.includes('@media print'), 'Missing @media print CSS');
    assert(studentHtml.includes('id="printableScorecard"'), 'Missing #printableScorecard container');
    assert(studentHtml.includes('id="printScorecardBtn"'), 'Missing #printScorecardBtn button');
    assert(studentHtml.includes('function populatePrintableScorecard('), 'Missing populatePrintableScorecard()');
    assert(studentHtml.includes('function printStudentScorecard('), 'Missing printStudentScorecard()');
  });

  // 5. Custom Marks & Difficulty Tag per Question
  console.log('\n▶ [FEATURE SUITE 5] Custom Marks & Difficulty Tag');
  const { gradeSession } = require('./src/examEngine');
  const weightedTopic = `Weighted_${Date.now()}`;
  db.insertQuestions(exam.id, [
    {
      topic: weightedTopic,
      question_number: 1,
      question_text: 'Easy 1-mark Q',
      question_html: '<p>Easy 1-mark Q</p>',
      options: [{ key: 'opt_0', letter: 'A', text: 'Yes' }, { key: 'opt_1', letter: 'B', text: 'No' }],
      correct_keys: ['opt_0'],
      correct_answers: ['A'],
      is_multiple_choice: false,
      marks: 1,
      difficulty: 'Easy'
    },
    {
      topic: weightedTopic,
      question_number: 2,
      question_text: 'Hard 4-mark Q',
      question_html: '<p>Hard 4-mark Q</p>',
      options: [{ key: 'opt_0', letter: 'A', text: 'Right' }, { key: 'opt_1', letter: 'B', text: 'Wrong' }],
      correct_keys: ['opt_0'],
      correct_answers: ['A'],
      is_multiple_choice: false,
      marks: 4,
      difficulty: 'Hard'
    }
  ]);

  const weightedRows = db.getQuestionsPreview(exam.id, weightedTopic);
  test('insertQuestions persists custom marks and difficulty tags', () => {
    assert.strictEqual(weightedRows.length, 2);
    assert.strictEqual(weightedRows[0].marks, 1);
    assert.strictEqual(weightedRows[0].difficulty, 'Easy');
    assert.strictEqual(weightedRows[1].marks, 4);
    assert.strictEqual(weightedRows[1].difficulty, 'Hard');
  });

  test('gradeSession computes weighted max_score and total_score in Standard Mode', () => {
    const res = gradeSession(weightedRows, { [weightedRows[1].id]: ['opt_0'] }, 70, false);
    assert.strictEqual(res.max_score, 5);
    assert.strictEqual(res.total_score, 4);
    assert.strictEqual(res.percentage, 80);
    assert.strictEqual(res.passed, true);
    assert.strictEqual(res.topic_scores[weightedTopic].total, 5);
    assert.strictEqual(res.topic_scores[weightedTopic].score, 4);
  });

  db.clearQuestionsForTopic(exam.id, weightedTopic);

  console.log('\n==============================================================================');
  console.log(`  Total: ${passed + failed} | Passed: ${passed} | Failed: ${failed}`);
  console.log('==============================================================================');
  if (failed > 0) process.exit(1);
}

run();
