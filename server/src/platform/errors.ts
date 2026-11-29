export class LlmonError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    /** Extra fields for the client, such as the id of an existing record. Never secrets. */
    public readonly details: Record<string, string> = {},
  ) {
    super(message);
  }
}

export const notFound = () => new LlmonError(404, "not_found");
