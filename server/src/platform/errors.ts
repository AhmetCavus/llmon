export class LlmonError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const notFound = () => new LlmonError(404, "not_found");
