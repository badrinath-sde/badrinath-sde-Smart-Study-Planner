import { useEffect, useRef, useState } from 'react';
import { getSchedules, getSubjects, generateTest, evaluateTest, getTestHistory } from '../api/axios';
import { Brain, Loader2, CheckCircle, XCircle, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';

const formatTimer = totalSeconds => {
  const safeSeconds = Math.max(0, totalSeconds || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

const formatDuration = totalSeconds => {
  const safeSeconds = Math.max(0, totalSeconds || 0);
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
};

const getRemainingSeconds = test => {
  if (!test?.startedAt) return test?.timeLimitSeconds || 600;
  const startedAt = new Date(test.startedAt).getTime();
  const now = Date.now();
  const elapsedSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return Math.max(0, (test.timeLimitSeconds || 600) - elapsedSeconds);
};

const showRetryToast = () =>
  toast('Test generation is taking a break. Please try again after 5 minutes.', {
    duration: 4000,
    style: {
      borderRadius: '12px',
      background: '#FFFBEB',
      color: '#92400E',
      border: '1px solid #FCD34D',
      padding: '12px 16px',
      fontSize: '14px',
    },
  });

const WeeklyTest = () => {
  const [subjects, setSubjects] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [testHistory, setTestHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [activeTest, setActiveTest] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [results, setResults] = useState(null);
  const [selectedHistoryTest, setSelectedHistoryTest] = useState(null);
  const [timeLeft, setTimeLeft] = useState(600);
  const [tab, setTab] = useState('test');
  const autoSubmitTriggeredRef = useRef(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!activeTest || results || evaluating) return undefined;

    setTimeLeft(getRemainingSeconds(activeTest));
    const intervalId = setInterval(() => {
      setTimeLeft(current => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => clearInterval(intervalId);
  }, [activeTest, results, evaluating]);

  useEffect(() => {
    if (!activeTest || results || evaluating || timeLeft > 0 || autoSubmitTriggeredRef.current) {
      return;
    }

    autoSubmitTriggeredRef.current = true;
    toast('Time is over. Submitting your test automatically.');
    handleSubmit(true);
  }, [activeTest, results, evaluating, timeLeft]);

  const fetchData = async () => {
    try {
      const [subRes, schedRes, histRes] = await Promise.all([getSubjects(), getSchedules(), getTestHistory()]);
      setSubjects(subRes.data);
      setSchedules(schedRes.data);
      setTestHistory(histRes.data);
      setSelectedHistoryTest(current =>
        current ? histRes.data.find(test => test._id === current._id) || null : histRes.data[0] || null
      );
    } catch {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const topics = schedules
    .filter(schedule => {
      if (!selectedSubject) return false;
      const subject = JSON.parse(selectedSubject);
      return schedule.subject.name === subject.name;
    })
    .map(schedule => schedule.topic)
    .filter((value, index, array) => array.indexOf(value) === index);

  const handleStartTest = async () => {
    if (!selectedSubject || !selectedTopic) {
      return toast.error('Please select subject and topic');
    }

    setGenerating(true);
    try {
      const subject = JSON.parse(selectedSubject);
      const { data } = await generateTest({ subject, topic: selectedTopic, difficulty });
      autoSubmitTriggeredRef.current = false;
      setActiveTest(data);
      setAnswers(new Array(data.questions.length).fill(''));
      setResults(null);
      setTimeLeft(getRemainingSeconds(data));
    } catch {
      showRetryToast();
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async isAutoSubmit => {
    if (!activeTest || evaluating) return;

    setEvaluating(true);
    try {
      const { data } = await evaluateTest({ testId: activeTest.testId, answers });
      setResults(data);
      toast.success(
        isAutoSubmit
          ? `Time up. Score: ${data.score}/${data.totalMarks} (${data.percentage}%)`
          : `Score: ${data.score}/${data.totalMarks} (${data.percentage}%)`
      );
      fetchData();
    } catch {
      autoSubmitTriggeredRef.current = false;
      toast.error('Failed to evaluate');
    } finally {
      setEvaluating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Weekly Tests</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">AI-powered quizzes based on your study topics</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('test')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'test' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
          }`}
        >
          Take Test
        </button>
        <button
          onClick={() => setTab('history')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            tab === 'history' ? 'bg-blue-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
          }`}
        >
          History
        </button>
      </div>

      {tab === 'test' && (
        <>
          {!activeTest && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
                <Brain className="w-5 h-5" /> Weekly Test
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-5">
                AI-powered exam with 20 MCQs, 1 mark each, for a total of 20 marks.
                You get 10 minutes, and unanswered questions will receive zero if time runs out.
              </p>

              {schedules.length === 0 ? (
                <p className="text-amber-600 dark:text-amber-400 text-sm bg-amber-50 dark:bg-amber-900/20 p-3 rounded-lg">
                  Please add study schedules first before taking tests.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-4 mb-5">
                    <div className="flex-1 min-w-[160px]">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Subject</label>
                      <select
                        value={selectedSubject}
                        onChange={e => {
                          setSelectedSubject(e.target.value);
                          setSelectedTopic('');
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="">Select subject</option>
                        {subjects.map(subject => (
                          <option key={subject._id} value={JSON.stringify({ name: subject.name, color: subject.color })}>
                            {subject.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex-1 min-w-[160px]">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Topic</label>
                      <select
                        value={selectedTopic}
                        onChange={e => setSelectedTopic(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option value="">Select topic</option>
                        {topics.map(topic => (
                          <option key={topic} value={topic}>
                            {topic}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="w-[160px]">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Difficulty</label>
                      <select
                        value={difficulty}
                        onChange={e => setDifficulty(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      >
                        <option>Easy</option>
                        <option>Medium</option>
                        <option>Hard</option>
                      </select>
                    </div>
                  </div>
                  <button
                    onClick={handleStartTest}
                    disabled={generating}
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-100 dark:shadow-none flex items-center gap-2 disabled:opacity-60"
                  >
                    {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Brain className="w-5 h-5" />}
                    {generating ? 'Generating...' : 'Start Test'}
                  </button>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mt-6">
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-600">
                  <p className="text-2xl font-bold text-blue-600">20</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">questions</p>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">MCQ Only</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-600">
                  <p className="text-2xl font-bold text-blue-600">1</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">mark each</p>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">Every Question</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-600">
                  <p className="text-2xl font-bold text-orange-600">10</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">minutes</p>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">Time Limit</p>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-xl p-4 text-center border border-gray-200 dark:border-gray-600">
                  <p className="text-2xl font-bold text-green-600">20</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">marks</p>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mt-1">Total Marks</p>
                </div>
              </div>
            </div>
          )}

          {activeTest && !results && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">Answer the Questions</h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    Auto-submit will happen when the timer reaches zero.
                  </p>
                </div>
                <div
                  className={`px-4 py-2 rounded-xl border text-center min-w-[120px] ${
                    timeLeft <= 60
                      ? 'bg-red-50 border-red-200 text-red-600 dark:bg-red-900/20 dark:border-red-800'
                      : 'bg-blue-50 border-blue-200 text-blue-600 dark:bg-blue-900/20 dark:border-blue-800'
                  }`}
                >
                  <p className="text-xs uppercase tracking-wider font-semibold">Time Left</p>
                  <p className="text-2xl font-bold">{formatTimer(timeLeft)}</p>
                </div>
              </div>

              <div className="space-y-6">
                {activeTest.questions.map((question, index) => (
                  <div key={index} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                    <div className="flex items-start gap-3 mb-3">
                      <span className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0">
                        {index + 1}
                      </span>
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white">{question.question}</p>
                        <span className="text-xs text-gray-500 mt-1 inline-block">MCQ ({question.marks} mark)</span>
                      </div>
                    </div>
                    <div className="space-y-2 ml-11">
                      {question.options.map((option, optionIndex) => (
                        <label
                          key={optionIndex}
                          className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                            answers[index] === option
                              ? 'bg-primary-50 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800'
                              : 'hover:bg-gray-100 dark:hover:bg-gray-600 border border-transparent'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q${index}`}
                            value={option}
                            checked={answers[index] === option}
                            onChange={() => {
                              const nextAnswers = [...answers];
                              nextAnswers[index] = option;
                              setAnswers(nextAnswers);
                            }}
                            className="accent-blue-600"
                          />
                          <span className="text-sm text-gray-700 dark:text-gray-300">{option}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => handleSubmit(false)}
                disabled={evaluating}
                className="mt-6 px-8 py-3 bg-green-600 hover:bg-green-700 text-white rounded-xl font-semibold transition-colors flex items-center gap-2 disabled:opacity-60"
              >
                {evaluating ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
                {evaluating ? 'Submitting...' : 'Submit Test'}
              </button>
            </div>
          )}

          {results && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <div className="text-center mb-6">
                <Trophy className="w-12 h-12 text-yellow-500 mx-auto mb-3" />
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Score: {results.score}/{results.totalMarks}
                </h2>
                <p className="text-lg text-blue-600 font-semibold">{results.percentage}%</p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                  Time taken: {formatDuration(results.timeTakenSeconds)}
                </p>
              </div>
              <div className="space-y-4">
                {results.feedback.map((feedback, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-xl border ${
                      feedback.isCorrect
                        ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800'
                        : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {feedback.isCorrect ? (
                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{feedback.question}</p>
                        <p className="text-sm mt-2">
                          <span className="text-gray-500">Your answer:</span>{' '}
                          <span className="text-gray-700 dark:text-gray-300 font-medium">{feedback.userAnswer || '(empty)'}</span>
                        </p>
                        <p className="text-sm">
                          <span className="text-gray-500">Correct answer:</span>{' '}
                          <span className="text-blue-700 dark:text-blue-400 font-semibold">{feedback.correctAnswer}</span>
                        </p>
                        {feedback.suggestion && (
                          <p className="text-sm mt-2 text-gray-600 dark:text-gray-400 italic bg-white/50 dark:bg-black/20 p-2 rounded-lg border border-gray-100 dark:border-gray-800">
                            {feedback.suggestion}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <span
                            className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded ${
                              feedback.marksAwarded >= (activeTest.questions[index]?.marks || 0)
                                ? 'bg-green-100 text-green-700'
                                : feedback.marksAwarded > 0
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {feedback.marksAwarded} / {activeTest.questions[index]?.marks || 0} Marks
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => {
                  autoSubmitTriggeredRef.current = false;
                  setActiveTest(null);
                  setResults(null);
                  setAnswers([]);
                  setTimeLeft(600);
                }}
                className="mt-6 px-6 py-2.5 bg-sidebar hover:bg-blue-600 text-white rounded-xl font-medium transition-colors"
              >
                Take Another Test
              </button>
            </div>
          )}
        </>
      )}

      {tab === 'history' && (
        <div className="grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] gap-6">
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Test History</h2>
            {testHistory.length > 0 ? (
              <div className="space-y-3">
                {testHistory.map(test => (
                  <button
                    key={test._id}
                    type="button"
                    onClick={() => setSelectedHistoryTest(test)}
                    className={`w-full text-left flex items-center justify-between p-4 rounded-xl border transition-colors ${
                      selectedHistoryTest?._id === test._id
                        ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800'
                        : 'bg-gray-50 dark:bg-gray-700/50 border-transparent hover:border-gray-300 dark:hover:border-gray-600'
                    }`}
                  >
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">{test.subject.name} - {test.topic}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-1">
                        <span>{test.difficulty}</span>
                        <span>•</span>
                        <span>{new Date(test.createdAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{formatDuration(test.timeTakenSeconds)}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg text-gray-900 dark:text-white">{test.score}/{test.totalMarks}</p>
                      <p
                        className={`text-sm font-medium ${
                          (test.score / test.totalMarks) * 100 >= 70
                            ? 'text-green-600'
                            : (test.score / test.totalMarks) * 100 >= 40
                              ? 'text-yellow-600'
                              : 'text-red-600'
                        }`}
                      >
                        {Math.round((test.score / test.totalMarks) * 100)}%
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-sm text-center py-8">No test history yet</p>
            )}
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
            {selectedHistoryTest ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                      {selectedHistoryTest.subject.name} - {selectedHistoryTest.topic}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400 mt-1">
                      <span>{selectedHistoryTest.difficulty}</span>
                      <span>•</span>
                      <span>{new Date(selectedHistoryTest.createdAt).toLocaleString()}</span>
                      <span>•</span>
                      <span>Time taken: {formatDuration(selectedHistoryTest.timeTakenSeconds)}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {selectedHistoryTest.score}/{selectedHistoryTest.totalMarks}
                    </p>
                    <p className="text-sm font-semibold text-blue-600">
                      {Math.round((selectedHistoryTest.score / selectedHistoryTest.totalMarks) * 100)}%
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {selectedHistoryTest.questions.map((question, index) => {
                    const savedFeedback = selectedHistoryTest.feedback?.[index];
                    const userAnswer = selectedHistoryTest.userAnswers?.[index] || '';
                    const marksAwarded = savedFeedback?.marksAwarded ?? 0;
                    const isCorrect = savedFeedback?.isCorrect ?? false;

                    return (
                      <div
                        key={question._id || index}
                        className={`p-4 rounded-xl border ${
                          isCorrect
                            ? 'bg-green-50 dark:bg-green-900/10 border-green-200 dark:border-green-800'
                            : 'bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-800'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {isCorrect ? (
                            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                          ) : (
                            <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="font-medium text-gray-900 dark:text-white text-sm">
                              {index + 1}. {question.question}
                            </p>
                            <p className="text-sm mt-2">
                              <span className="text-gray-500">Your answer:</span>{' '}
                              <span className="text-gray-700 dark:text-gray-300">{userAnswer || '(empty)'}</span>
                            </p>
                            <p className="text-sm">
                              <span className="text-gray-500">Correct answer:</span>{' '}
                              <span className="text-blue-700 dark:text-blue-400 font-semibold">{question.correctAnswer}</span>
                            </p>
                            <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">
                              <span className="text-gray-500">Explanation:</span>{' '}
                              {question.explanation || savedFeedback?.suggestion || 'No explanation available.'}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <span
                                className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded ${
                                  marksAwarded >= (question.marks || 0) ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                }`}
                              >
                                {marksAwarded} / {question.marks || 0} Marks
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="h-full flex items-center justify-center text-center text-gray-400 text-sm">
                Select a test from the left to view its details.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WeeklyTest;
