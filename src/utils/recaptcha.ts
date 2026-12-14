import { errors } from '@strapi/utils';

const { ApplicationError, ValidationError } = errors;

const SITEVERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const CLIENT_ERROR_MESSAGE = 'Verification failed. Please try again.';
const DEFAULT_MIN_SCORE = 0.5;

export type RecaptchaAction = 'newsletter' | 'contact' | 'vacancy';

type SiteVerifyResponse = {
  success?: boolean;
  score?: number;
  action?: string;
  challenge_ts?: string;
  hostname?: string;
  'error-codes'?: string[];
};

type StrapiLike = {
  log: {
    error: (...args: unknown[]) => void;
    warn: (...args: unknown[]) => void;
  };
};

function normalizeString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function isRecaptchaEnabled(): boolean {
  const raw = normalizeString(process.env.RECAPTCHA_ENABLED).toLowerCase();

  if (raw === 'false' || raw === '0' || raw === 'off' || raw === 'no') {
    return false;
  }

  return true;
}

function getMinScore(): number {
  const parsed = Number.parseFloat(normalizeString(process.env.RECAPTCHA_MIN_SCORE));

  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
    return DEFAULT_MIN_SCORE;
  }

  return parsed;
}

/**
 * Reads the reCAPTCHA token from JSON (`body.recaptchaToken` or `body.data.recaptchaToken`)
 * or multipart form fields (vacancy apply).
 */
export function extractRecaptchaToken(body: unknown): string {
  if (!body || typeof body !== 'object') {
    return '';
  }

  const root = body as Record<string, unknown>;
  const topLevel = normalizeString(root.recaptchaToken);

  if (topLevel) {
    return topLevel;
  }

  const data = root.data;
  if (data && typeof data === 'object') {
    return normalizeString((data as Record<string, unknown>).recaptchaToken);
  }

  return '';
}

/**
 * Removes recaptchaToken from the request body so it is never persisted.
 */
export function stripRecaptchaToken(body: unknown): void {
  if (!body || typeof body !== 'object') {
    return;
  }

  const root = body as Record<string, unknown>;
  delete root.recaptchaToken;

  if (root.data && typeof root.data === 'object') {
    delete (root.data as Record<string, unknown>).recaptchaToken;
  }
}

async function verifyWithGoogle({
  secret,
  token,
  remoteip,
}: {
  secret: string;
  token: string;
  remoteip?: string;
}): Promise<SiteVerifyResponse> {
  const params = new URLSearchParams();
  params.set('secret', secret);
  params.set('response', token);

  if (remoteip) {
    params.set('remoteip', remoteip);
  }

  const response = await fetch(SITEVERIFY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`Google siteverify HTTP ${response.status}`);
  }

  return (await response.json()) as SiteVerifyResponse;
}

/**
 * Verifies a reCAPTCHA v3 token for a known action. Fail-closed when enabled.
 */
export async function assertRecaptchaValid({
  action,
  body,
  remoteip,
  strapi,
}: {
  action: RecaptchaAction;
  body: unknown;
  remoteip?: string;
  strapi: StrapiLike;
}): Promise<void> {
  if (!isRecaptchaEnabled()) {
    strapi.log.warn(`[recaptcha] Verification skipped (RECAPTCHA_ENABLED=false) for action=${action}`);
    stripRecaptchaToken(body);
    return;
  }

  const secret = normalizeString(process.env.RECAPTCHA_SECRET_KEY);

  if (!secret) {
    strapi.log.error(
      `[recaptcha] RECAPTCHA_ENABLED but RECAPTCHA_SECRET_KEY is missing (action=${action})`
    );
    stripRecaptchaToken(body);
    throw new ApplicationError(CLIENT_ERROR_MESSAGE);
  }

  const token = extractRecaptchaToken(body);
  stripRecaptchaToken(body);

  if (!token) {
    strapi.log.warn(`[recaptcha] Missing token for action=${action}`);
    throw new ValidationError(CLIENT_ERROR_MESSAGE);
  }

  let result: SiteVerifyResponse;

  try {
    result = await verifyWithGoogle({
      secret,
      token,
      remoteip: normalizeString(remoteip) || undefined,
    });
  } catch (error) {
    strapi.log.error(`[recaptcha] siteverify request failed for action=${action}`, error);
    throw new ApplicationError(CLIENT_ERROR_MESSAGE);
  }

  if (!result.success) {
    strapi.log.warn(
      `[recaptcha] Google rejected token for action=${action}`,
      result['error-codes'] || []
    );
    throw new ValidationError(CLIENT_ERROR_MESSAGE);
  }

  const returnedAction = normalizeString(result.action);

  if (returnedAction !== action) {
    strapi.log.warn(
      `[recaptcha] Action mismatch: expected=${action} got=${returnedAction || '(empty)'}`
    );
    throw new ValidationError(CLIENT_ERROR_MESSAGE);
  }

  const score = typeof result.score === 'number' ? result.score : Number.NaN;
  const minScore = getMinScore();

  if (!Number.isFinite(score) || score < minScore) {
    strapi.log.warn(
      `[recaptcha] Score too low for action=${action}: score=${score} min=${minScore}`
    );
    throw new ValidationError(CLIENT_ERROR_MESSAGE);
  }
}

export const RECAPTCHA_CLIENT_ERROR_MESSAGE = CLIENT_ERROR_MESSAGE;
