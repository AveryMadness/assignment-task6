import {
    addHours,
    castToNumber,
    formatAMPM,
    formatBytes,
    getMapsUrl,
    isTokenExpired,
    parseDateFieldFromJSONResponse,
    sanitizeEmail,
    updateDateWithNewTime,
    validateEmail,
} from './index';

const makeToken = (exp: number) => {
    const encode = (obj: object) => Buffer.from(JSON.stringify(obj)).toString('base64url');
    return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: '1', exp })}.signature`;
};

describe('formatBytes', () => {
    it('returns 0 Bytes for zero or invalid input', () => {
        expect(formatBytes(0)).toBe('0 Bytes');
        expect(formatBytes(NaN)).toBe('0 Bytes');
    });

    it('picks the right unit', () => {
        expect(formatBytes(512)).toBe('512 Bytes');
        expect(formatBytes(1024)).toBe('1 KB');
        expect(formatBytes(1536)).toBe('1.5 KB');
        expect(formatBytes(5 * 1024 * 1024)).toBe('5 MB');
    });

    it('respects the decimals argument', () => {
        expect(formatBytes(1234567, 1)).toBe('1.2 MB');
        expect(formatBytes(1234567, 0)).toBe('1 MB');
        expect(formatBytes(1234567, -1)).toBe('1 MB');
    });
});

describe('formatAMPM', () => {
    it('formats morning, noon and evening times', () => {
        expect(formatAMPM(new Date(2026, 0, 1, 9, 30))).toBe('9:30 am');
        expect(formatAMPM(new Date(2026, 0, 1, 12, 0))).toBe('12:00 pm');
        expect(formatAMPM(new Date(2026, 0, 1, 18, 45))).toBe('6:45 pm');
    });

    it('shows midnight as 12 am and pads minutes', () => {
        expect(formatAMPM(new Date(2026, 0, 1, 0, 5))).toBe('12:05 am');
    });
});

describe('addHours', () => {
    it('adds hours without changing the original date', () => {
        const start = new Date(2026, 0, 1, 10, 0);
        const result = addHours(start, 3);
        expect(result.getHours()).toBe(13);
        expect(start.getHours()).toBe(10);
    });

    it('rolls over to the next day', () => {
        const result = addHours(new Date(2026, 0, 1, 22, 0), 4);
        expect(result.getDate()).toBe(2);
        expect(result.getHours()).toBe(2);
    });
});

describe('updateDateWithNewTime', () => {
    it('keeps the date and takes the time, clearing seconds', () => {
        const result = updateDateWithNewTime(new Date(2026, 4, 20, 8, 0, 30), new Date(2000, 0, 1, 14, 15, 59));
        expect(result.getFullYear()).toBe(2026);
        expect(result.getMonth()).toBe(4);
        expect(result.getDate()).toBe(20);
        expect(result.getHours()).toBe(14);
        expect(result.getMinutes()).toBe(15);
        expect(result.getSeconds()).toBe(0);
    });
});

describe('sanitizeEmail', () => {
    it('trims and lowercases', () => {
        expect(sanitizeEmail('  Jane.Doe@Example.COM ')).toBe('jane.doe@example.com');
    });
});

describe('validateEmail', () => {
    it('accepts valid emails', () => {
        expect(validateEmail('jane.doe@example.com')).toBe(true);
        expect(validateEmail('  JANE@EXAMPLE.COM  ')).toBe(true);
    });

    it('rejects empty or malformed emails', () => {
        expect(validateEmail('')).toBe(false);
        expect(validateEmail('jane.doe')).toBe(false);
        expect(validateEmail('jane@')).toBe(false);
        expect(validateEmail('@example.com')).toBe(false);
        expect(validateEmail('jane doe@example.com')).toBe(false);
    });
});

describe('parseDateFieldFromJSONResponse', () => {
    it('converts the named field to a Date', () => {
        const input = [{ id: 1, dateTime: '2026-03-01T10:00:00.000Z' }] as any;
        const [event] = parseDateFieldFromJSONResponse(input, 'dateTime');
        expect(event.dateTime).toBeInstanceOf(Date);
        expect(event.dateTime.toISOString()).toBe('2026-03-01T10:00:00.000Z');
    });
});

describe('castToNumber', () => {
    it('converts numeric text', () => {
        expect(castToNumber('42')).toBe(42);
        expect(castToNumber('3.5')).toBe(3.5);
        expect(castToNumber('abc')).toBeNaN();
    });
});

describe('getMapsUrl', () => {
    it('builds a maps url for the coordinates', () => {
        const url = getMapsUrl({ latitude: 51.0447, longitude: -114.0719 });
        expect(url).toContain('51.0447,-114.0719');
    });
});

describe('isTokenExpired', () => {
    const now = Math.floor(Date.now() / 1000);

    it('is true for a token that expired', () => {
        expect(isTokenExpired(makeToken(now - 60))).toBe(true);
    });

    it('is false for a token that has not expired', () => {
        expect(isTokenExpired(makeToken(now + 3600))).toBe(false);
    });

    it('throws for a malformed token', () => {
        expect(() => isTokenExpired('not-a-token')).toThrow();
    });
});
