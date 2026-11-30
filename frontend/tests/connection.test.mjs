import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const vite = await createServer({
    configFile: false,
    root: fileURLToPath(new URL('..', import.meta.url)),
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});
const { browserTimezone, performanceFlagsFor } = await vite.ssrLoadModule('/src/connection.ts');

after(() => vite.close());

test('maps connection speed presets to RDP performance flags', () => {
    assert.equal(performanceFlagsFor('lan'), 0x180);
    assert.equal(performanceFlagsFor('broadband'), 0x185);
    assert.equal(performanceFlagsFor('low'), 0x6f);
});

test('redirects a fixed browser timezone without inventing daylight rules', () => {
    assert.deepEqual(browserTimezone(new Date('2026-11-30T00:00:00Z'), 'Asia/Shanghai'), {
        bias: -480,
        standard_name: 'Asia/Shanghai',
        standard_date: null,
        standard_bias: 0,
        daylight_name: 'Asia/Shanghai',
        daylight_date: null,
        daylight_bias: 0,
    });
});

test('builds northern hemisphere daylight saving transitions', () => {
    assert.deepEqual(browserTimezone(new Date('2026-11-30T00:00:00Z'), 'America/New_York'), {
        bias: 300,
        standard_name: 'America/New_York',
        standard_date: {
            month: 11,
            day_of_week: 0,
            day: 1,
            hour: 2,
            minute: 0,
            second: 0,
            milliseconds: 0,
        },
        standard_bias: 0,
        daylight_name: 'America/New_York',
        daylight_date: {
            month: 3,
            day_of_week: 0,
            day: 2,
            hour: 2,
            minute: 0,
            second: 0,
            milliseconds: 0,
        },
        daylight_bias: -60,
    });
});

test('builds southern hemisphere daylight saving transitions', () => {
    const timezone = browserTimezone(new Date('2026-07-01T00:00:00Z'), 'Australia/Sydney');
    assert.equal(timezone.bias, -600);
    assert.equal(timezone.daylight_bias, -60);
    assert.deepEqual(timezone.daylight_date, {
        month: 10,
        day_of_week: 0,
        day: 1,
        hour: 2,
        minute: 0,
        second: 0,
        milliseconds: 0,
    });
    assert.deepEqual(timezone.standard_date, {
        month: 4,
        day_of_week: 0,
        day: 1,
        hour: 3,
        minute: 0,
        second: 0,
        milliseconds: 0,
    });
});

test('uses the last-weekday occurrence instead of its ordinal week', () => {
    const timezone = browserTimezone(new Date('2026-07-01T00:00:00Z'), 'Europe/Berlin');
    assert.equal(timezone.daylight_date.month, 3);
    assert.equal(timezone.daylight_date.day, 5);
    assert.equal(timezone.daylight_date.hour, 2);
    assert.equal(timezone.standard_date.month, 10);
    assert.equal(timezone.standard_date.day, 5);
    assert.equal(timezone.standard_date.hour, 3);
});
