/**
 * Highly resilient database and API fetch transaction retry helper with exponential backoff and randomized jitter.
 */

/**
 * Retries a database query function if it returns an error or fails.
 * @param queryFn A function that returns a promise resolving to a Supabase style response object containing data and error.
 * @param retries Maximum number of retries before bubble-up.
 * @param delay Initial retry delay in milliseconds.
 */
export async function dbRetry<T>(
  queryFn: () => Promise<{ data: T | null; error: any }>,
  retries: number = 3,
  delay: number = 100
): Promise<{ data: T | null; error: any }> {
  try {
    const result = await queryFn();
    if (result.error && retries > 0) {
      console.warn(`[dbRetry] DB operation failed (Retries remaining: ${retries}). Delaying ${delay}ms. Error:`, result.error);
      // Calculate exponential backoff delay with 0-50ms jitter
      const nextDelay = delay * 2 + Math.floor(Math.random() * 50);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return dbRetry(queryFn, retries - 1, nextDelay);
    }
    return result;
  } catch (err) {
    if (retries <= 0) {
      return { data: null, error: err };
    }
    console.warn(`[dbRetry] Catch block triggered (Retries remaining: ${retries}). Delaying ${delay}ms. Error:`, err);
    const nextDelay = delay * 2 + Math.floor(Math.random() * 50);
    await new Promise((resolve) => setTimeout(resolve, delay));
    return dbRetry(queryFn, retries - 1, nextDelay);
  }
}

/**
 * Retries an arbitrary async function.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  retries: number = 3,
  delay: number = 100
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries <= 0) throw err;
    console.warn(`[withRetry] Operation threw error. Retrying in ${delay}ms. Retries left: ${retries}`, err);
    const nextDelay = delay * 2 + Math.floor(Math.random() * 50);
    await new Promise((resolve) => setTimeout(resolve, delay));
    return withRetry(fn, retries - 1, nextDelay);
  }
}
