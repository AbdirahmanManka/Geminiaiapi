import { GoogleGenAI, Type, Schema } from "@google/genai";
import { QuizConfig, Question } from "../types";

const SYSTEM_INSTRUCTION = `
You are an expert Islamic Scholar and Quiz Master.
Your task is to generate unique, challenging, and accurate multiple-choice questions about Islam.
Strictly adhere to the JSON schema.
Ensure references are authentic (Quran Surah:Ayah, Sahih Hadith) or labeled "General Knowledge".
Avoid controversy. Focus on facts, history, and theology.
`;

const questionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    questionText: { type: Type.STRING },
    options: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Exactly 4 options"
    },
    correctIndex: { type: Type.INTEGER, description: "Index of the correct option (0-3)" },
    category: { type: Type.STRING },
    difficulty: { type: Type.STRING },
    explanation: { type: Type.STRING, description: "Why the answer is correct (max 30 words)" },
    references: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "Source tags like 'Quran 2:183' or 'Sahih Bukhari'"
    }
  },
  required: ["questionText", "options", "correctIndex", "category", "explanation"]
};

const quizResponseSchema: Schema = {
  type: Type.ARRAY,
  items: questionSchema
};

export const generateQuizQuestions = async (config: QuizConfig): Promise<Question[]> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const categoryString = config.categories.length > 0 
    ? config.categories.join(", ") 
    : "Mix of Ramadan, Salah, Zakah, Hajj, Seerah, Battles, History, Quran, Angels, Jannah, Jahannam";

  // Add randomness to prompt
  const seed = Math.floor(Math.random() * 1000000);
  
  const prompt = `
    Generate ${config.questionCount} multiple-choice questions.
    Topics: ${categoryString}.
    Difficulty: ${config.difficulty}.
    Random Seed: ${seed} (Ensure questions are different from previous requests).
    
    IMPORTANT:
    - Randomize the questions significantly.
    - Do not repeat common "pillars of Islam" questions unless requested.
    - Dig into details of Seerah, specific Battles, Quranic stories.
    - Output pure JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: quizResponseSchema,
        temperature: 0.6, // Higher temperature for more variety
      },
    });

    const text = response.text;
    if (!text) throw new Error("Empty response from AI");

    const rawQuestions = JSON.parse(text);

    return rawQuestions.map((q: any) => ({
      id: crypto.randomUUID(),
      questionText: q.questionText,
      options: q.options,
      correctIndex: q.correctIndex,
      category: q.category,
      difficulty: q.difficulty,
      explanation: q.explanation,
      references: q.references || ["General Knowledge"]
    }));

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
