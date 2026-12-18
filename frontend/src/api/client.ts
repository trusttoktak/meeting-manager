import { ApiError, isErrorResponse, LONG_WAIT, UnreachableError } from './errors';
import type { paths } from './schema';

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

export type PathWith<M extends Method> = {
  [P in keyof paths]: paths[P] extends Record<M, { responses: unknown }> ? P : never;
}[keyof paths];

/** The paths that answer with a file instead of JSON, and the type of that file */
const fileTypes = { '/meetings/{id}/ics': 'text/calendar' } as const;
type FilePath = keyof typeof fileTypes;
type JsonPathWith<M extends Method> = Exclude<PathWith<M>, FilePath>;

export type Operation<M extends Method, P extends PathWith<M>> = paths[P][M & keyof paths[P]];

type ContentOf<T> = T extends { content: Record<string, infer Body> } ? Body : undefined;

/** What a successful call answers */
export type Result<Op> = Op extends { responses: infer R }
  ? { [Status in keyof R]: Status extends 200 | 201 | 204 ? ContentOf<R[Status]> : never }[keyof R]
  : never;

type PathOptions<Op> = Op extends { parameters: { path: infer Path } } ? { path: Path } : { path?: never };
type QueryOptions<Op> = Op extends { parameters: { query?: infer Query } } ? { query?: Query } : { query?: never };
type BodyOptions<Op> = Op extends { requestBody: { content: { 'application/json': infer Body } } } ? { body: Body } : { body?: never };
type Options<Op> = PathOptions<Op> & QueryOptions<Op> & BodyOptions<Op> & { signal?: AbortSignal };

/** The options can be left out only when the contract requires none of them. */
type Arguments<Op> = object extends Options<Op> ? [options?: Options<Op>] : [options: Options<Op>];

interface AnyOptions {
  path?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  signal?: AbortSignal;
}

function buildUrl(path: string, options: AnyOptions) {
  const filled = path.replace(/\{(\w+)\}/g, (_, name: string) => encodeURIComponent(options.path?.[name] ?? ''));
  const url = new URL(`/api${filled}`, window.location.origin);
  for (const [name, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined) url.searchParams.set(name, String(value));
  }
  return url;
}

/**
 * Calls the API with types taken from the contract.
 * Rejects with ApiError, UnreachableError, or the AbortError of an aborted signal.
 * There is no timeout on purpose: a sleeping server can take more than a minute to answer (SPEC 10).
 */
export async function request<M extends Method, P extends JsonPathWith<M>>(
  method: M,
  path: P,
  ...[options]: Arguments<Operation<M, P>>
): Promise<Result<Operation<M, P>>> {
  // Callers are checked against the contract by Arguments. Inside, the endpoint is not known any more.
  const { body, signal, ...target } = (options ?? {}) as AnyOptions;

  const { response, content } = await fetchWhole(
    buildUrl(path, target),
    {
      method: method.toUpperCase(),
      signal,
      ...(body !== undefined && { body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }),
    },
    (answer) => answer.text(),
  );
  if (!response.ok) throw failureOf(response.status, content);

  // The contract is the only source of these types, so the successful body is trusted as is.
  if (response.status === 204) return undefined as Result<Operation<M, P>>;
  try {
    return JSON.parse(content) as Result<Operation<M, P>>;
  } catch {
    throw new UnreachableError(response.status);
  }
}

/**
 * Asks for a file with types taken from the contract. A link to it would leave a failure to the browser,
 * which says only that the download failed (SPEC 4.4). Rejects like request.
 */
export async function requestFile<P extends FilePath>(path: P, ...[options]: Arguments<Operation<'get', P>>): Promise<Blob> {
  const { signal, ...target } = (options ?? {}) as AnyOptions;
  const { response, content } = await fetchWhole(buildUrl(path, target), { signal }, (answer) => answer.blob());
  if (!response.ok) throw failureOf(response.status, await content.text());
  // Such as the page of the app, which the host gives for a path that it cannot pass to the API
  if (!response.headers.get('Content-Type')?.startsWith(fileTypes[path])) throw new UnreachableError(response.status);
  return content;
}

/** Sends a request and reads the whole answer. Rejects with UnreachableError, or the AbortError of an aborted signal. */
async function fetchWhole<Content>(url: URL, init: RequestInit, read: (response: Response) => Promise<Content>) {
  const startedAt = Date.now();
  try {
    const response = await fetch(url, init);
    return { response, content: await read(response) };
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new UnreachableError(undefined, Date.now() - startedAt > LONG_WAIT);
  }
}

/** Why the API did not do what was asked. Anything but an error of the contract came from something in front of it. */
function failureOf(status: number, text: string) {
  try {
    const data: unknown = JSON.parse(text);
    if (isErrorResponse(data)) return new ApiError(status, data.error);
  } catch {
    // Not JSON: told apart below
  }
  return new UnreachableError(status);
}
