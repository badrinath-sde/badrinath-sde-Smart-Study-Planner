const debug = process.env.GEMINI_DEBUG === 'true';

const generateQuestions = async (subject, topic, difficulty) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('Question generation is temporarily unavailable.');
  }

  const modelsToTry = [
    'gemini-flash-latest'
  ];
  const totalQuestions = 20;
  const totalBatches = 3;
  const batchSizes = Array.from({ length: totalBatches }, (_, index) =>
    Math.floor(totalQuestions / totalBatches) + (index < totalQuestions % totalBatches ? 1 : 0)
  );

  let lastError = null;

  for (const model of modelsToTry) {
    try {
      console.log(`Attempting question generation with [${model}] in batches...`);
      const normalizedQuestions = [];

      for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
        const batchQuestions = await generateQuestionBatch({
          apiKey,
          model,
          subject,
          topic,
          difficulty,
          batchIndex,
          batchSize: batchSizes[batchIndex],
          totalBatches
        });
        normalizedQuestions.push(...batchQuestions);
      }

      if (normalizedQuestions.length !== totalQuestions) {
        throw new Error(`AI returned ${normalizedQuestions.length} valid MCQs instead of ${totalQuestions}`);
      }
      
      console.log(`Successfully generated questions with [${model}]`);
      return normalizedQuestions;
    } catch (error) {
      console.error(`Error with [${model}]:`, error.message);
      lastError = error.message;
    }
  }

  throw new Error(lastError || 'Question generation is temporarily unavailable.');
};

async function generateQuestionBatch({ apiKey, model, subject, topic, difficulty, batchIndex, batchSize, totalBatches }) {
  const maxRetries = 2;
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const promptText = getGenerationPrompt(subject, topic, difficulty, batchIndex, batchSize, totalBatches);
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: {
              response_mime_type: "application/json",
              temperature: 0.2,
              maxOutputTokens: 2500
            }
          })
        }
      );

      const responseText = await response.text();
      console.log(`Gemini [${model}] Batch ${batchIndex + 1} Status:`, response.status);
      if (debug) {
        console.log(`Gemini [${model}] Batch ${batchIndex + 1} prompt:`, promptText.slice(0, 2000));
        console.log(`Gemini [${model}] Batch ${batchIndex + 1} raw response text:`, responseText.slice(0, 2000));
      }

      let data;
      try {
        data = JSON.parse(responseText);
      } catch (jsonError) {
        const message = response.ok
          ? 'Gemini returned invalid JSON'
          : `Gemini HTTP ${response.status} returned invalid JSON`;
        if (debug) {
          console.error(`Gemini [${model}] Batch ${batchIndex + 1} JSON parse error:`, jsonError.message);
        }
        throw new Error(message);
      }

      if (!response.ok) {
        const errorMsg = data.error?.message || `Gemini HTTP ${response.status}`;
        if (debug) {
          console.error(`Gemini [${model}] Batch ${batchIndex + 1} HTTP error response:`, data);
        }
        throw new Error(errorMsg);
      }

      if (!data.candidates || !data.candidates[0]) {
        const errorMsg = data.error?.message || 'No candidates in response';
        if (debug) {
          console.error(`Gemini [${model}] Batch ${batchIndex + 1} no candidate data:`, JSON.stringify(data));
        }
        throw new Error(errorMsg);
      }

      const text = extractResponseText(data, debug);
      const parsed = parseAiJson(text, debug);
      if (!parsed.questions) {
        if (debug) {
          console.error(`Parsed AI JSON was invalid for batch ${batchIndex + 1}:`, text);
        }
        throw new Error(`Invalid JSON structure from AI in batch ${batchIndex + 1}`);
      }

      const normalizedQuestions = normalizeQuestions(parsed.questions, batchSize);
      if (normalizedQuestions.length !== batchSize) {
        throw new Error(`Batch ${batchIndex + 1} returned ${normalizedQuestions.length} valid MCQs instead of ${batchSize}`);
      }

      return normalizedQuestions;
    } catch (error) {
      lastError = error;
      if (error.message.includes('truncated') && attempt < maxRetries) {
        console.log(`Gemini [${model}] Batch ${batchIndex + 1} truncated, retrying (attempt ${attempt + 1}/${maxRetries + 1})`);
        continue;
      }
      throw error;
    }
  }

  throw lastError;
}

const getGenerationPrompt = (subject, topic, difficulty, batchIndex, batchSize, totalBatches) => `Generate ${batchSize} unique MCQs for ${subject} ${topic} (${difficulty}).

- Short questions, 4 options A-D (1-5 words each), correct answer, 3-5 word explanation.

Output ONLY minified JSON: {"questions":[{"type":"mcq","question":"string","options":["A) opt","B) opt","C) opt","D) opt"],"correctAnswer":"A) opt","explanation":"string","marks":1}]}`;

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

function extractResponseText(data, debug = false) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts
    .map(part => part?.text || '')
    .join('')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();

  if (!text) {
    if (debug) {
      console.error('Gemini response had no text content:', JSON.stringify(data));
    }
    throw new Error('Empty AI response');
  }

  return text;
}

function parseAiJson(text, debug = false) {
  try {
    return JSON.parse(text);
  } catch (error) {
    if (debug) {
      console.error('JSON parsing failed, raw text:', text);
      console.error('Parsing error:', error.message);
    }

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

module.exports = { generateQuestions, evaluateAnswers };
