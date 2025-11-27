
import React, { useState, useEffect, useRef } from 'react';
import { AppScreen, Difficulty, QuizConfig, QuizSession, LeaderboardEntry, QuizResultEntry } from './types';
import { CATEGORIES, QUESTION_COUNTS, DEFAULT_DIFFICULTY } from './constants';
import { generateQuizQuestions } from './services/geminiService';
import { fetchGlobalLeaderboard, saveQuizResult } from './services/supabaseClient';
import { Button, Card, Statistic, Tag, Table, Timer } from './components/UIComponents';

// Icons
const HomeIcon = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const TrophyIcon = () => <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="text-amber-500"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
const ReloadIcon = () => <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>;

// --- Page Components (Simulating Next.js Pages) ---

// 1. Home Page
const HomePage: React.FC<{ 
  onStart: (config: QuizConfig) => void, 
  onViewLeaderboard: () => void 
}> = ({ onStart, onViewLeaderboard }) => {
  const [name, setName] = useState('');
  const [count, setCount] = useState(10);
  const [selectedCats, setSelectedCats] = useState<string[]>([]);

  const toggleCat = (cat: string) => {
    if (selectedCats.includes(cat)) setSelectedCats(selectedCats.filter(c => c !== cat));
    else setSelectedCats([...selectedCats, cat]);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
      <div className="text-center py-8">
        <h1 className="text-4xl font-bold text-teal-800 mb-2 font-serif">Islamic Quiz Challenge</h1>
        <p className="text-slate-500 text-lg">Test your knowledge. Compete globally.</p>
      </div>

      <Card title="Configure Session" className="shadow-lg border-t-4 border-t-teal-600">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Display Name</label>
            <input 
              value={name} onChange={e => setName(e.target.value)}
              className="w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-teal-500 outline-none"
              placeholder="Enter your name..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Number of Questions</label>
            <div className="flex gap-2">
              {QUESTION_COUNTS.map(c => (
                <button
                  key={c}
                  onClick={() => setCount(c)}
                  className={`px-4 py-2 rounded-md border text-sm font-medium transition-all ${
                    count === c ? "bg-teal-600 text-white border-teal-600" : "bg-white text-slate-600 hover:border-teal-400"
                  }`}
                >{c}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Topics (Optional)</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map(cat => (
                <button
                  key={cat} onClick={() => toggleCat(cat)}
                  className={`px-3 py-1 rounded-full text-xs border transition-all ${
                    selectedCats.includes(cat) 
                    ? "bg-amber-50 text-amber-700 border-amber-300" 
                    : "bg-white text-slate-500 border-slate-200 hover:border-teal-300"
                  }`}
                >
                  {selectedCats.includes(cat) && "✓ "} {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 flex gap-4">
            <Button 
              size="lg" block 
              onClick={() => {
                if (!name) return alert("Please enter a name");
                onStart({ userName: name, questionCount: count, categories: selectedCats, difficulty: DEFAULT_DIFFICULTY });
              }}
            >
              Start Quiz
            </Button>
            <Button variant="default" size="lg" onClick={onViewLeaderboard}>
              Leaderboard
            </Button>
          </div>
        </div>
      </Card>
      
      {!process.env.SUPABASE_URL && (
         <div className="text-center text-xs text-red-400 bg-red-50 p-2 rounded">
           Supabase keys missing. Leaderboard will be disabled.
         </div>
      )}
    </div>
  );
};

// 2. Quiz Page
const QuizPage: React.FC<{ 
  session: QuizSession, 
  onAnswer: (idx: number, optIdx: number) => void,
  onNext: () => void,
  onPrev: () => void,
  onSubmit: () => void
}> = ({ session, onAnswer, onNext, onPrev, onSubmit }) => {
  const question = session.questions[session.currentQuestionIndex];
  const isLast = session.currentQuestionIndex === session.questions.length - 1;
  const hasAnsweredCurrent = session.userAnswers[session.currentQuestionIndex] !== undefined;
  const allAnswered = Object.keys(session.userAnswers).length === session.questions.length;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border border-slate-200">
        <div>
          <h2 className="font-bold text-slate-700">{session.userName}</h2>
          <span className="text-xs text-slate-500">Question {session.currentQuestionIndex + 1} / {session.questions.length}</span>
        </div>
        <div className="text-right">
           <div className="text-xs text-slate-400 uppercase tracking-wide">Time</div>
           <Timer start={session.startedAt} />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
        <div 
          className="bg-teal-500 h-full transition-all duration-300" 
          style={{ width: `${((session.currentQuestionIndex + 1) / session.questions.length) * 100}%` }}
        />
      </div>

      <Card className="min-h-[300px]" title={
        <div className="flex justify-between items-start">
           <span>{question.questionText}</span>
           <Tag color="gold">{question.category}</Tag>
        </div>
      }>
        <div className="space-y-3 mt-2">
          {question.options.map((opt, idx) => {
            const isSelected = session.userAnswers[session.currentQuestionIndex] === idx;
            return (
              <div 
                key={idx}
                onClick={() => onAnswer(session.currentQuestionIndex, idx)}
                className={`p-4 rounded-lg border cursor-pointer transition-all flex items-center gap-4 ${
                  isSelected 
                  ? "bg-teal-50 border-teal-500 ring-1 ring-teal-500" 
                  : "bg-white border-slate-200 hover:border-teal-300 hover:bg-slate-50"
                }`}
              >
                <div className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs ${
                  isSelected ? "bg-teal-600 border-teal-600 text-white" : "border-slate-300 text-slate-400"
                }`}>
                  {String.fromCharCode(65 + idx)}
                </div>
                <span className={`flex-1 ${isSelected ? "text-teal-900 font-medium" : "text-slate-700"}`}>{opt}</span>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="flex justify-between pt-4">
        <Button onClick={onPrev} disabled={session.currentQuestionIndex === 0} variant="default">Previous</Button>
        {isLast ? (
           <Button onClick={onSubmit} size="lg" disabled={!allAnswered} className={allAnswered ? "animate-pulse" : ""}>Submit Quiz</Button>
        ) : (
           <Button onClick={onNext} disabled={!hasAnsweredCurrent}>Next</Button>
        )}
      </div>
    </div>
  );
};

// 3. Results Page
const ResultsPage: React.FC<{ session: QuizSession, onRestart: () => void, onViewLeaderboard: () => void }> = ({ session, onRestart, onViewLeaderboard }) => {
  const hasSavedRef = useRef(false);
  
  useEffect(() => {
    // Auto-save result on mount (only once per session)
    if (session.isFinished && !hasSavedRef.current) {
      hasSavedRef.current = true;
      const resultData: QuizResultEntry = {
        username: session.userName,
        score: session.score,
        total_questions: session.questions.length,
        correct_answers: session.score,
        wrong_answers: session.questions.length - session.score,
        topics: [...new Set(session.questions.map(q => q.category))],
        difficulty: session.questions[0].difficulty // simplified
      };
      saveQuizResult(resultData);
    }
  }, [session]);

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Score Summary */}
        <Card className="col-span-1 border-t-4 border-t-amber-500 text-center py-8">
           <h3 className="text-slate-500 uppercase tracking-widest text-xs font-bold mb-2">Total Score</h3>
           <div className="text-6xl font-bold text-teal-700 mb-2">{session.score} <span className="text-2xl text-slate-400">/ {session.questions.length}</span></div>
           <p className="text-slate-500 text-sm">
             {(session.score / session.questions.length) > 0.7 ? "Excellent Masha'Allah!" : "Good effort!"}
           </p>
           <div className="mt-6 space-y-2">
             <Button block onClick={onRestart} icon={<ReloadIcon />}>Play Again</Button>
             <Button block variant="default" onClick={onViewLeaderboard}>Leaderboard</Button>
           </div>
        </Card>

        {/* Detailed Review */}
        <div className="col-span-1 md:col-span-2 space-y-4">
           <h3 className="font-bold text-lg text-slate-800">Review Answers</h3>
           {session.questions.map((q, i) => {
             const userAns = session.userAnswers[i];
             const isCorrect = userAns === q.correctIndex;
             return (
               <Card key={q.id} className={`border-l-4 ${isCorrect ? "border-l-green-500" : "border-l-red-500"}`} bordered={true}>
                 <div className="flex justify-between mb-2">
                    <span className="font-semibold text-slate-800">Q{i+1}: {q.questionText}</span>
                    {isCorrect ? <Tag color="green">Correct</Tag> : <Tag color="red">Incorrect</Tag>}
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4 text-sm mt-3">
                    <div className={isCorrect ? "text-green-700" : "text-red-700"}>
                      <span className="block text-xs text-slate-400 uppercase">Your Answer</span>
                      {q.options[userAns]}
                    </div>
                    {!isCorrect && (
                      <div className="text-teal-700">
                        <span className="block text-xs text-slate-400 uppercase">Correct Answer</span>
                        {q.options[q.correctIndex]}
                      </div>
                    )}
                 </div>

                 <div className="mt-3 pt-3 border-t border-slate-100 text-sm text-slate-600 bg-slate-50 p-3 rounded">
                   <span className="font-semibold">Explanation: </span> {q.explanation}
                 </div>
               </Card>
             );
           })}
        </div>
      </div>
    </div>
  );
};

// 4. Leaderboard Page
const LeaderboardPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [data, setData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchGlobalLeaderboard().then(res => {
      setData(res);
      setLoading(false);
    });
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Global Leaderboard</h2>
        <Button onClick={onBack} variant="default" icon={<HomeIcon />}>Back Home</Button>
      </div>

      <Card className="p-0 overflow-hidden shadow-md">
        {loading ? (
          <div className="p-12 text-center text-slate-400">Loading ranking data...</div>
        ) : (
          <Table 
            headers={['Rank', 'Name', 'Total Score', 'Games Played']}
            data={data}
            renderRow={(row, i) => (
              <tr key={row.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3 font-mono text-slate-500">#{i + 1}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{row.name}</td>
                <td className="px-4 py-3 font-bold text-teal-600">{row.score}</td>
                <td className="px-4 py-3 text-slate-500">{row.total_games}</td>
              </tr>
            )}
          />
        )}
      </Card>
      
      {!process.env.SUPABASE_URL && (
        <div className="text-center text-amber-600 bg-amber-50 p-4 rounded-lg">
          <p>Demo Mode: Connect Supabase to see real-time global rankings.</p>
        </div>
      )}
    </div>
  );
};

// --- Main App Orchestrator ---

const App: React.FC = () => {
  const [screen, setScreen] = useState<AppScreen>(AppScreen.HOME);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [error, setError] = useState('');

  const startQuiz = async (config: QuizConfig) => {
    setScreen(AppScreen.LOADING);
    try {
      const questions = await generateQuizQuestions(config);
      setSession({
        sessionId: crypto.randomUUID(),
        userName: config.userName,
        questions,
        currentQuestionIndex: 0,
        userAnswers: {},
        isFinished: false,
        score: 0,
        startedAt: Date.now()
      });
      setScreen(AppScreen.QUIZ);
    } catch (err: any) {
      setError(err.message || 'Failed to start quiz');
      setScreen(AppScreen.ERROR);
    }
  };

  const handleAnswer = (qIdx: number, optIdx: number) => {
    if (!session) return;
    setSession({
      ...session,
      userAnswers: { ...session.userAnswers, [qIdx]: optIdx }
    });
  };

  const handleSubmit = () => {
    if (!session) return;
    // Calculate Score
    let score = 0;
    session.questions.forEach((q, i) => {
      if (session.userAnswers[i] === q.correctIndex) score++;
    });
    setSession({ ...session, isFinished: true, score });
    setScreen(AppScreen.RESULTS);
  };

  const LoadingScreen = () => (
    <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
      <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin" />
      <p className="text-slate-500 animate-pulse">Consulting the archives...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-12">
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-xl text-teal-700 cursor-pointer" onClick={() => setScreen(AppScreen.HOME)}>
             <span className="bg-teal-600 text-white px-2 py-1 rounded-md text-sm">IQ</span> Islamic Quiz
          </div>
          {session && !session.isFinished && screen === AppScreen.QUIZ && (
            <Button size="sm" variant="text" onClick={() => { if(confirm("Quit?")) setScreen(AppScreen.HOME) }}>Quit</Button>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 pt-8">
        {screen === AppScreen.HOME && (
          <HomePage onStart={startQuiz} onViewLeaderboard={() => setScreen(AppScreen.LEADERBOARD)} />
        )}
        
        {screen === AppScreen.LOADING && <LoadingScreen />}
        
        {screen === AppScreen.QUIZ && session && (
          <QuizPage 
            session={session} 
            onAnswer={handleAnswer}
            onNext={() => setSession({ ...session, currentQuestionIndex: session.currentQuestionIndex + 1 })}
            onPrev={() => setSession({ ...session, currentQuestionIndex: session.currentQuestionIndex - 1 })}
            onSubmit={handleSubmit}
          />
        )}

        {screen === AppScreen.RESULTS && session && (
          <ResultsPage 
            session={session} 
            onRestart={() => setScreen(AppScreen.HOME)} 
            onViewLeaderboard={() => setScreen(AppScreen.LEADERBOARD)}
          />
        )}

        {screen === AppScreen.LEADERBOARD && (
          <LeaderboardPage onBack={() => setScreen(AppScreen.HOME)} />
        )}

        {screen === AppScreen.ERROR && (
          <div className="text-center pt-12">
            <div className="text-red-500 font-bold text-xl mb-4">Error</div>
            <p className="text-slate-600 mb-6">{error}</p>
            <Button onClick={() => setScreen(AppScreen.HOME)}>Try Again</Button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
