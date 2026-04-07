const generateQuestions = async (subject, topic, difficulty) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    return getSampleQuestions(subject, topic, difficulty);
  }

  const modelsToTry = [
    'gemini-2.0-flash',
    'gemini-pro-latest',
    'gemini-flash-latest'
  ];

  let lastError = null;
  let sawTruncationError = false;

  for (const model of modelsToTry) {
    try {
      console.log(`Attempting question generation with [${model}] in batches...`);
      const normalizedQuestions = [];

      for (let batchIndex = 0; batchIndex < 10; batchIndex++) {
        const batchQuestions = await generateQuestionBatch({
          apiKey,
          model,
          subject,
          topic,
          difficulty,
          batchIndex,
          batchSize: 2
        });
        normalizedQuestions.push(...batchQuestions);
      }

      if (normalizedQuestions.length !== 20) {
        throw new Error(`AI returned ${normalizedQuestions.length} valid MCQs instead of 20`);
      }
      
      console.log(`Successfully generated questions with [${model}]`);
      return normalizedQuestions;
    } catch (error) {
      console.error(`Error with [${model}]:`, error.message);
      lastError = error.message;
      if (/truncated/i.test(error.message)) {
        sawTruncationError = true;
      }
    }
  }

  if (sawTruncationError) {
    console.warn('All Gemini models produced truncated responses. Falling back to sample questions.');
    return getSampleQuestions(subject, topic, difficulty);
  }

  throw new Error(`AI Generation Failed. Last Error: ${lastError}. Please check your API key quota or try again in a few minutes.`);
};

async function generateQuestionBatch({ apiKey, model, subject, topic, difficulty, batchIndex, batchSize }) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: getGenerationPrompt(subject, topic, difficulty, batchIndex, batchSize) }] }],
        generationConfig: {
          response_mime_type: "application/json",
          temperature: 0.2,
          maxOutputTokens: 1400
        }
      })
    }
  );

  const data = await response.json();
  console.log(`Gemini [${model}] Batch ${batchIndex + 1} Status:`, response.status);

  if (!data.candidates || !data.candidates[0]) {
    const errorMsg = data.error?.message || 'No candidates in response';
    throw new Error(errorMsg);
  }

  const text = extractResponseText(data);
  const parsed = parseAiJson(text);
  if (!parsed.questions) {
    throw new Error(`Invalid JSON structure from AI in batch ${batchIndex + 1}`);
  }

  const normalizedQuestions = normalizeQuestions(parsed.questions, batchSize);
  if (normalizedQuestions.length !== batchSize) {
    throw new Error(`Batch ${batchIndex + 1} returned ${normalizedQuestions.length} valid MCQs instead of ${batchSize}`);
  }

  return normalizedQuestions;
}

const getGenerationPrompt = (subject, topic, difficulty, batchIndex, batchSize) => `Generate a rigorous academic test for a student studying ${subject} at ${difficulty} level.
Topic: "${topic}"
Batch: ${batchIndex + 1} of 10

Test Structure:
1. Generate exactly ${batchSize} unique Multiple Choice Questions (1 mark each).

Requirements:
- These questions must be different from the other batches for this same topic.
- Each question text must be short and clear.
- MCQ questions should have 4 options (A, B, C, D).
- Each option must be 1 to 5 words only.
- Each MCQ must include the correct answer and a very short explanation of why that answer is correct.
- Keep each explanation to 4 to 8 words maximum.
- Difficulty: ${difficulty}

RETURN ONLY A MINIFIED RAW JSON OBJECT.
NO MARKDOWN, NO PREAMBLE, NO TEXT AFTER THE JSON, NO COMMENTS, NO TRAILING COMMAS.

JSON Structure:
{
  "questions": [
    {
      "type": "mcq",
      "question": "string",
      "options": ["A) option", "B) option", "C) option", "D) option"],
      "correctAnswer": "A) option",
      "explanation": "string",
      "marks": 1
    }
  ]
}`;

const evaluateAnswers = async (questions, userAnswers) => {
  return evaluateLocally(questions, userAnswers);
};

function evaluateLocally(questions, userAnswers) {
  return questions.map((q, i) => {
    const submittedAnswer = userAnswers[i] || '';
    const userAnswer = submittedAnswer.trim();
    const correctAnswer = (q.correctAnswer || '').trim();
    const normalizeOption = value => {
      const trimmed = (value || '').trim();
      const match = trimmed.match(/^([A-D])\)/i);
      return match ? match[1].toUpperCase() : trimmed.toLowerCase();
    };
    const isCorrect = normalizeOption(userAnswer) === normalizeOption(correctAnswer);
    const explanation = q.explanation || `The correct answer is: ${q.correctAnswer}`;

    return {
      question: q.question,
      userAnswer: submittedAnswer,
      correctAnswer: q.correctAnswer,
      isCorrect,
      marksAwarded: isCorrect ? q.marks : 0,
      suggestion: isCorrect ? `Correct. ${explanation}` : explanation
    };
  });
}

function normalizeQuestions(questions = [], limit = 20) {
  return questions
    .filter(question => question && question.type === 'mcq' && question.question && Array.isArray(question.options) && question.options.length === 4 && question.correctAnswer)
    .slice(0, limit)
    .map(question => ({
      type: 'mcq',
      question: question.question,
      options: question.options.map(option => String(option)),
      correctAnswer: String(question.correctAnswer),
      explanation: question.explanation ? String(question.explanation) : `The correct answer is ${question.correctAnswer}.`,
      marks: 1
    }));
}

function extractResponseText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts
    .map(part => part?.text || '')
    .join('')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  if (!text) {
    throw new Error('Empty AI response');
  }

  return text;
}

function parseAiJson(text) {
  try {
    return JSON.parse(text);
  } catch (error) {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');

    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      } catch {
        // Fall through to throw the original parsing error with context.
      }
    }

    const isProbablyTruncated =
      /unterminated string|unexpected end/i.test(error.message) ||
      !text.trim().endsWith('}');

    if (isProbablyTruncated) {
      throw new Error('AI response was truncated before the JSON finished. Please retry.');
    }

    throw error;
  }
}

function getSampleQuestions(subject, topic, difficulty) {
  const mcqs = [];
  for (let i = 1; i <= 20; i++) {
    mcqs.push({
      type: 'mcq',
      question: `Sample MCQ ${i}: Which of the following is related to "${topic}" in ${subject}?`,
      options: [`A) Option A for Q${i}`, `B) Option B for Q${i}`, `C) Option C for Q${i}`, `D) Option D for Q${i}`],
      correctAnswer: `A) Option A for Q${i}`,
      explanation: `Option A is the correct choice for sample MCQ ${i} because it is the intended example answer for ${topic} at ${difficulty} level.`,
      marks: 1
    });
  }

  return mcqs;
}

module.exports = { generateQuestions, evaluateAnswers };
