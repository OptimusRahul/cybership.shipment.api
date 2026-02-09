/**
 * Generic operation interface for carrier operations
 */
export interface IOperation<TInput, TOutput> {
  /**
   * Execute the operation with given input
   * @param input Operation input
   * @returns Operation output
   */
  execute(input: TInput): Promise<TOutput>;
}
