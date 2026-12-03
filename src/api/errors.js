/**
 * Normalised API errors (§5.2, §6.3). Every failure becomes an ApiError with
 * { status, code, message, fields }. Server messages win; Arabic fallbacks fill gaps.
 */

export const ERROR_CODE = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  USER_BANNED: 'USER_BANNED',
  PHONE_ALREADY_REGISTERED: 'PHONE_ALREADY_REGISTERED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  OTP_INVALID: 'OTP_INVALID',
  OTP_EXPIRED: 'OTP_EXPIRED',
  OTP_ATTEMPTS_EXCEEDED: 'OTP_ATTEMPTS_EXCEEDED',
  OTP_RATE_LIMITED: 'OTP_RATE_LIMITED',
  ITEM_UNAVAILABLE: 'ITEM_UNAVAILABLE',
  INVALID_SCHEDULE: 'INVALID_SCHEDULE',
  LOCATION_REQUIRED: 'LOCATION_REQUIRED',
  CANCEL_WINDOW_EXPIRED: 'CANCEL_WINDOW_EXPIRED',
  INVALID_STATE: 'INVALID_STATE',
  AMOUNT_NOT_MULTIPLE_OF_5: 'AMOUNT_NOT_MULTIPLE_OF_5',
  REFUND_EXCEEDS_DEPOSIT: 'REFUND_EXCEEDS_DEPOSIT',
  PACKAGE_OWNER_TOOL: 'PACKAGE_OWNER_TOOL',
  REQUEST_ALREADY_TAKEN: 'REQUEST_ALREADY_TAKEN',
  OWN_BOOKING: 'OWN_BOOKING',
  ALREADY_PAID: 'ALREADY_PAID',
  NOT_FOUND: 'NOT_FOUND',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  SERVER_ERROR: 'SERVER_ERROR',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  UNKNOWN: 'UNKNOWN',
});

/** Arabic fallback message per code (§6.3). */
export const ERROR_MESSAGES = Object.freeze({
  VALIDATION_ERROR: 'بعض الحقول غير صحيحة. راجعها وأعد المحاولة.',
  UNAUTHORIZED: 'انتهت جلستك. سجّل الدخول من جديد.',
  FORBIDDEN: 'لا تملك صلاحية تنفيذ هذا الإجراء.',
  USER_BANNED: 'تم إيقاف هذا الحساب.',
  PHONE_ALREADY_REGISTERED: 'هذا الرقم مسجّل مسبقاً.',
  INVALID_CREDENTIALS: 'رقم الموبايل أو كلمة السر غير صحيحة.',
  OTP_INVALID: 'كود التحقق غير صحيح.',
  OTP_EXPIRED: 'انتهت صلاحية كود التحقق. اطلب كوداً جديداً.',
  OTP_ATTEMPTS_EXCEEDED: 'تجاوزت عدد المحاولات المسموح. اطلب كوداً جديداً.',
  OTP_RATE_LIMITED: 'طلبت رسائل كثيرة. انتظر قليلاً ثم أعد المحاولة.',
  ITEM_UNAVAILABLE: 'إحدى الأدوات لم تعد متاحة في هذا الموعد.',
  INVALID_SCHEDULE: 'الموعد أو المدة غير صالحة.',
  LOCATION_REQUIRED: 'حدّد موقعك على الخريطة للتوصيل أو الاستلام.',
  CANCEL_WINDOW_EXPIRED: 'انتهت مهلة الإلغاء. تواصل مع الشركة لإلغاء الحجز.',
  INVALID_STATE: 'لا يمكن تنفيذ هذا الإجراء في حالة الحجز الحالية.',
  AMOUNT_NOT_MULTIPLE_OF_5: 'يجب أن يكون المبلغ من مضاعفات 5.',
  REFUND_EXCEEDS_DEPOSIT: 'مبلغ الاسترداد أكبر من الوديعة المحصّلة.',
  PACKAGE_OWNER_TOOL: 'لا يمكن إضافة أداة مملوكة لمالك إلى باقة.',
  REQUEST_ALREADY_TAKEN: 'أخذ فني آخر هذا الطلب.',
  OWN_BOOKING: 'لا يمكنك قبول طلب لحجزك.',
  ALREADY_PAID: 'صُرفت هذه الأرباح مسبقاً.',
  NOT_FOUND: 'لم نجد ما تبحث عنه.',
  NETWORK_ERROR: 'تعذّر الاتصال بالخادم. تحقّق من الإنترنت وأعد المحاولة.',
  TIMEOUT: 'استغرق الخادم وقتاً طويلاً. أعد المحاولة.',
  SERVER_ERROR: 'حدث خطأ في الخادم. أعد المحاولة بعد قليل.',
  INVALID_RESPONSE: 'وصلت بيانات غير متوقعة من الخادم.',
  UNKNOWN: 'حدث خطأ غير متوقع.',
});

const STATUS_FALLBACK_CODE = {
  400: ERROR_CODE.VALIDATION_ERROR,
  401: ERROR_CODE.UNAUTHORIZED,
  403: ERROR_CODE.FORBIDDEN,
  404: ERROR_CODE.NOT_FOUND,
  422: ERROR_CODE.VALIDATION_ERROR,
  429: ERROR_CODE.OTP_RATE_LIMITED,
};

export class ApiError extends Error {
  /**
   * @param {{ status: number, code: string, message?: string, fields?: Record<string, string> | null, details?: unknown, retryAfterSeconds?: number | null }} init
   */
  constructor({ status, code, message, fields = null, details, retryAfterSeconds = null }) {
    super(message || ERROR_MESSAGES[code] || ERROR_MESSAGES.UNKNOWN);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.details = details;
    /** Seconds to wait before retrying (429 responses, G11). */
    this.retryAfterSeconds = retryAfterSeconds;
  }

  is(code) {
    return this.code === code;
  }
}

function hasArabic(text) {
  return typeof text === 'string' && /[؀-ۿ]/.test(text);
}

/**
 * Picks the user-facing message: the server's when it is Arabic text, otherwise
 * our fallback for the code (the backend may send English developer messages).
 */
export function messageFor(code, serverMessage) {
  // NestJS validation sends an array of messages, some Arabic, some English (P10.1).
  const text = Array.isArray(serverMessage)
    ? serverMessage.filter(hasArabic).join('، ')
    : serverMessage;
  if (hasArabic(text)) return text;
  return ERROR_MESSAGES[code] ?? ERROR_MESSAGES.UNKNOWN;
}

function normaliseFields(fields) {
  if (!fields || typeof fields !== 'object') return null;
  const result = {};
  for (const [key, value] of Object.entries(fields)) {
    result[key] = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
  }
  return Object.keys(result).length ? result : null;
}

/** retryAfterSeconds from the body, or the standard Retry-After header (seconds). */
function retryAfter(body, headers) {
  const fromBody = Number(body.retryAfterSeconds);
  if (Number.isFinite(fromBody) && fromBody > 0) return Math.ceil(fromBody);
  const raw =
    typeof headers?.get === 'function' ? headers.get('retry-after') : headers?.['retry-after'];
  const fromHeader = Number(raw);
  return Number.isFinite(fromHeader) && fromHeader > 0 ? Math.ceil(fromHeader) : null;
}

/**
 * Converts anything thrown by axios (or our own code) into an ApiError.
 * @param {unknown} error
 * @returns {ApiError}
 */
export function normalizeError(error) {
  if (error instanceof ApiError) return error;

  const response = error?.response;
  if (response) {
    const status = response.status;
    const body = response.data && typeof response.data === 'object' ? response.data : {};
    const code =
      typeof body.code === 'string' && body.code
        ? body.code
        : (STATUS_FALLBACK_CODE[status] ??
          (status >= 500 ? ERROR_CODE.SERVER_ERROR : ERROR_CODE.UNKNOWN));
    return new ApiError({
      status,
      code,
      message: messageFor(code, body.message),
      fields: normaliseFields(body.fields),
      // The whole body when it has no details: a 409 on confirm carries removedTools,
      // splitPackages and the current cart at the top level (khan-api Full, 1.5).
      details: body.details ?? body,
      retryAfterSeconds: retryAfter(body, response.headers),
    });
  }

  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return new ApiError({ status: 0, code: ERROR_CODE.TIMEOUT });
  }
  if (error?.isAxiosError || error?.request || error?.code === 'ERR_NETWORK') {
    return new ApiError({ status: 0, code: ERROR_CODE.NETWORK_ERROR });
  }
  if (error?.name === 'ZodError') {
    return new ApiError({ status: 0, code: ERROR_CODE.INVALID_RESPONSE, details: error.issues });
  }
  return new ApiError({ status: 0, code: ERROR_CODE.UNKNOWN });
}
