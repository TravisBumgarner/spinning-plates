/** Everything goes to the log file on this Mac; nothing is sent anywhere. */
export const log = {
  error: (error: unknown, context: Record<string, unknown> = {}): void => {
    const cause = error instanceof Error ? error : new Error(String(error))
    void window.api.logError(cause.stack ?? cause.message, context)
  },
}
