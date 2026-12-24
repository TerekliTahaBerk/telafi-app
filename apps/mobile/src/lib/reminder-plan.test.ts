import { addDays } from '@telafi/shared';
import { describe, expect, it } from 'vitest';
import { deviceDay } from './dates';
import { planReminders, reminderStatus } from './reminder-plan';
import { OTHER_TOPIC, question, TOPIC } from './test-data';

const now = new Date(2026, 11, 22, 12, 0);
const time = { hour: 19, minute: 0 };
const days = (list: ReturnType<typeof planReminders>) => list.map((r) => deviceDay(r.at));

describe('hatırlatma planı', () => {
  it('soru yoksa ya da bütün tekrarlar bittiyse kurulmaz', () => {
    expect(planReminders([], time, now)).toEqual([]);
    expect(planReminders([question({ dueOn: null }), question({ status: 'review' })], time, now)).toEqual([]);
  });
  it('ilk bildirim sorunun gününde, seçilen saatte', () => {
    const [first] = planReminders([question({ dueOn: '2026-12-25' }), question({ dueOn: '2026-12-26' })], time, now);
    expect(first).toEqual({ at: new Date(2026, 11, 25, 19, 0), count: 1, topics: [{ id: TOPIC, n: 1 }] });
  });
  it('bugünün saati geçtiyse yarından başlar', () => {
    const plan = planReminders([question({ dueOn: '2026-12-22' })], time, new Date(2026, 11, 22, 20, 0));
    expect(days(plan)[0]).toBe('2026-12-23');
  });
  it('iki haftadan sonra her gün göndermez ve iOS sınırını aşmaz', () => {
    const list = Array.from({ length: 60 }, (_, i) => question({ dueOn: addDays('2026-12-22', i) }));
    expect(planReminders(list, time, now).length).toBeLessThanOrEqual(40);
    expect(planReminders([question({ dueOn: '2026-12-22' })], time, now)).toHaveLength(14);
  });
  it('bildirimde o gün zamanı gelen konular, çok sorudan aza yazılır', () => {
    const list = [question({ topicId: OTHER_TOPIC, dueOn: '2026-12-23' }), question({ dueOn: '2026-12-23' }), question({ dueOn: '2026-12-23' }), question({ topicId: OTHER_TOPIC, dueOn: '2026-12-30' })];
    expect(planReminders(list, time, now)[0]!.topics).toEqual([{ id: TOPIC, n: 2 }, { id: OTHER_TOPIC, n: 1 }]);
  });
});

it('izin yoksa hatırlatma kurulu görünmez', () => {
  expect((['granted', 'denied', 'ask', null] as const).map((p) => reminderStatus(time, p))).toEqual(['on', 'blocked', 'off', null]);
  expect((['granted', 'denied', null] as const).map((p) => reminderStatus('off', p))).toEqual(['off', 'off', 'off']);
});
