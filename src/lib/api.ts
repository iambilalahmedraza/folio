/** Browser-side fetch helper. Throws ApiError with a message that can be shown. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly currentRevision?: number,
  ) {
    super(message);
  }
}

export async function api<T = null>(path: string, method = "GET", body?: unknown): Promise<T> {
  const isForm = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      result?.error?.message ?? "Something went wrong. Please try again.",
      result?.error?.currentRevision,
    );
  }
  return result.data as T;
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";
