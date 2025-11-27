import { createClient } from '@supabase/supabase-js';
import { LeaderboardEntry, QuizResultEntry } from '../types';

// Verify environment variables are loaded
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Supabase environment variables are missing!');
  console.error('SUPABASE_URL:', supabaseUrl ? 'Set' : 'Missing');
  console.error('SUPABASE_ANON_KEY:', supabaseKey ? 'Set' : 'Missing');
}

export const supabase = createClient(
  supabaseUrl || '',
  supabaseKey || ''
);

/**
 * Fetches the global leaderboard.
 */
export const fetchGlobalLeaderboard = async (): Promise<LeaderboardEntry[]> => {
  try {
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
      console.error('Supabase credentials are missing');
      return [];
    }

    console.log('Fetching leaderboard...');
    const { data, error } = await supabase
      .from('leaderboard')
      .select('*')
      .order('score', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching leaderboard:', error);
      return [];
    }

    console.log('Leaderboard fetched successfully, entries:', data?.length || 0);
    return (data || []) as LeaderboardEntry[];
  } catch (error) {
    console.error('Unexpected error fetching leaderboard:', error);
    return [];
  }
};

/**
 * Saves the result of a single quiz session.
 */
export const saveQuizResult = async (result: QuizResultEntry) => {
  try {
    // Verify Supabase connection
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
      console.error('Supabase credentials are missing');
      return;
    }

    console.log('Saving quiz result:', result);

    // 1. Save specific game result
    // Prepare data - only include fields that exist in the database
    const quizData: any = {
      username: result.username,
      score: result.score,
      total_questions: result.total_questions,
      correct_answers: result.correct_answers,
      wrong_answers: result.wrong_answers
    };

    // Handle topics - try as JSON string first (common Supabase pattern)
    if (Array.isArray(result.topics) && result.topics.length > 0) {
      quizData.topics = JSON.stringify(result.topics);
    } else if (result.topics) {
      quizData.topics = JSON.stringify([result.topics]);
    }

    // Only include difficulty if the column exists (removed for now based on error)
    // quizData.difficulty = result.difficulty;

    console.log('Inserting quiz data:', quizData);

    const { error: resultError, data: insertedData } = await supabase
      .from('quiz_results')
      .insert([quizData])
      .select();

    if (resultError) {
      console.error('Error saving quiz result:', resultError);
      console.error('Error details:', {
        message: resultError.message,
        details: resultError.details,
        hint: resultError.hint,
        code: resultError.code
      });
      // Continue to leaderboard update even if quiz_results insert fails
      // (quiz_results might be optional or have schema issues)
    } else {
      console.log('Quiz result saved successfully');
    }

    // 2. Update Leaderboard (Upsert logic)
    // Use upsert to handle race conditions - if name exists, update; otherwise insert
    // First, try to get existing user to calculate new score
    const { data: existingUser } = await supabase
      .from('leaderboard')
      .select('*')
      .eq('name', result.username)
      .maybeSingle();

    const newScore = existingUser 
      ? existingUser.score + result.score  // Add to existing score
      : result.score;  // New user's score

    // Use upsert with onConflict to atomically handle insert/update
    // Note: This requires a unique constraint on 'name' column in Supabase
    const { error: upsertError } = await supabase
      .from('leaderboard')
      .upsert({
        name: result.username,
        score: newScore
      }, {
        onConflict: 'name'  // This will update if name exists, insert if not
      });

    if (upsertError) {
      console.error('Error upserting leaderboard:', upsertError);
      // Fallback to manual check if upsert fails (e.g., no unique constraint)
      if (existingUser) {
        const { error: updateError } = await supabase
          .from('leaderboard')
          .update({ score: newScore })
          .eq('id', existingUser.id);
        if (updateError) {
          console.error('Error updating leaderboard (fallback):', updateError);
        } else {
          console.log('Leaderboard updated successfully (fallback)');
        }
      } else {
        const { error: insertError } = await supabase
          .from('leaderboard')
          .insert([{ name: result.username, score: result.score }]);
        if (insertError) {
          console.error('Error inserting into leaderboard (fallback):', insertError);
        } else {
          console.log('New leaderboard entry created (fallback)');
        }
      }
    } else {
      console.log(existingUser ? 'Leaderboard updated successfully' : 'New leaderboard entry created');
    }
  } catch (error) {
    console.error('Unexpected error saving quiz result:', error);
  }
};
