import type { TimezoneInfo, TimezoneSystemTime } from '@ird/rdp';

export type ConnectionSpeed = 'lan' | 'broadband' | 'low';

export function performanceFlagsFor(speed: ConnectionSpeed): number {
    switch (speed) {
        case 'lan':
            return 0x180;
        case 'broadband':
            return 0x185;
        case 'low':
            return 0x6f;
    }
}

export function browserTimezone(
    now = new Date(),
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
): TimezoneInfo {
    const year = now.getUTCFullYear();
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
    });
    const offsetAt = (timestamp: number): number => {
        const parts = Object.fromEntries(
            formatter
                .formatToParts(timestamp)
                .filter((part) => part.type !== 'literal')
                .map((part) => [part.type, Number(part.value)]),
        );
        const local = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
        return (local - Math.floor(timestamp / 1000) * 1000) / 60000;
    };
    const fixed = (offset: number): TimezoneInfo => ({
        bias: -offset,
        standard_name: timeZone,
        standard_date: null,
        standard_bias: 0,
        daylight_name: timeZone,
        daylight_date: null,
        daylight_bias: 0,
    });

    const start = Date.UTC(year, 0, 1);
    const end = Date.UTC(year + 1, 0, 1);
    const step = 24 * 60 * 60 * 1000;
    const samples: Array<{ timestamp: number; offset: number }> = [];
    for (let timestamp = start; timestamp <= end; timestamp += step) {
        samples.push({ timestamp, offset: offsetAt(timestamp) });
    }

    const offsets = new Set(samples.map((sample) => sample.offset));
    if (offsets.size === 1) {
        return fixed(samples[0].offset);
    }

    const standardOffset = Math.min(...offsets);
    const otherOffsets = [...offsets].filter((offset) => offset !== standardOffset);
    if (otherOffsets.length !== 1) {
        return fixed(offsetAt(now.getTime()));
    }
    const daylightOffset = otherOffsets[0];

    const transitions: Array<{ timestamp: number; before: number; after: number }> = [];
    for (let index = 1; index < samples.length; index += 1) {
        const previous = samples[index - 1];
        const current = samples[index];
        if (previous.offset === current.offset) {
            continue;
        }

        let low = previous.timestamp;
        let high = current.timestamp;
        while (high - low > 60000) {
            const middle = low + Math.floor((high - low) / 120000) * 60000;
            if (offsetAt(middle) === previous.offset) {
                low = middle;
            } else {
                high = middle;
            }
        }
        transitions.push({ timestamp: high, before: previous.offset, after: current.offset });
    }

    const daylightStart = transitions.find(
        (transition) => transition.before === standardOffset && transition.after === daylightOffset,
    );
    const daylightEnd = transitions.find(
        (transition) => transition.before === daylightOffset && transition.after === standardOffset,
    );
    if (!daylightStart || !daylightEnd || transitions.length !== 2) {
        return fixed(offsetAt(now.getTime()));
    }

    return {
        bias: -standardOffset,
        standard_name: timeZone,
        standard_date: transitionTime(daylightEnd.timestamp, daylightOffset),
        standard_bias: 0,
        daylight_name: timeZone,
        daylight_date: transitionTime(daylightStart.timestamp, standardOffset),
        daylight_bias: standardOffset - daylightOffset,
    };
}

function transitionTime(timestamp: number, offset: number): TimezoneSystemTime {
    const local = new Date(timestamp + offset * 60000);
    const month = local.getUTCMonth() + 1;
    const date = local.getUTCDate();
    const daysInMonth = new Date(Date.UTC(local.getUTCFullYear(), month, 0)).getUTCDate();
    return {
        month,
        day_of_week: local.getUTCDay(),
        day: date + 7 > daysInMonth ? 5 : Math.ceil(date / 7),
        hour: local.getUTCHours(),
        minute: local.getUTCMinutes(),
        second: local.getUTCSeconds(),
        milliseconds: 0,
    };
}
