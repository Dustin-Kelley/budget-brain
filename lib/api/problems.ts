export type FieldError = {
  field: string;
  message: string;
};

export type ApiResult = {
  status: number;
  body: unknown;
};

const PROBLEM_BASE = 'https://www.budgetbrain.io/problems';

export function problem(
  status: number,
  slug: string,
  title: string,
  detail: string,
  errors?: FieldError[],
): ApiResult {
  const body: Record<string, unknown> = {
    type: `${PROBLEM_BASE}/${slug}`,
    title,
    status,
    detail,
  };
  if (errors && errors.length > 0) body.errors = errors;
  return { status, body };
}

export function validation(message: string, field?: string): ApiResult {
  const errors = field ? [{ field, message }] : undefined;
  return problem(422, 'validation-error', 'Validation failed', message, errors);
}

export function notFound(detail = 'That record was not found.'): ApiResult {
  return problem(404, 'not-found', 'Not found', detail);
}
