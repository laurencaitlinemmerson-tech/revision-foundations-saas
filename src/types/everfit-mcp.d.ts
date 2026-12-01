/** The slice of the unofficial Everfit client the server sync uses. */
declare module 'everfit-mcp/client' {
  export function createClient(opts: {
    email?: string;
    password?: string;
    deviceId?: string;
    timezone?: string;
    token?: string;
    getOtp?: () => string | Promise<string>;
  }): {
    listTrainingSessions(range: { start_date: string; end_date: string }): Promise<unknown[]>;
    getTrainingSession(assignmentId: string, opts?: { raw?: boolean }): Promise<unknown>;
  };
}
