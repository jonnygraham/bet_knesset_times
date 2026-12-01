import moment from 'moment';
import { xml2js } from 'xml-js';
import { isIsraelDst, calculateErevShabbatChanukahTimes, calculateMotzashChanukahArvit, calculateTimes } from '../src/lookupTimes';
import { formatTimesMarkdown } from '../src/timesMdHandler';
import { prepareShabbatTimes, prepareWeekdayTimes } from '../src/timesFileGenerator';

describe('Israel DST calculation', () => {
  test('correctly identifies winter standard time (IST)', () => {
    expect(isIsraelDst('2026-11-07')).toBe(false);
    expect(isIsraelDst('2026-11-14')).toBe(false);
    expect(isIsraelDst('2026-01-15')).toBe(false);
  });

  test('correctly identifies summer daylight saving time (IDT)', () => {
    expect(isIsraelDst('2026-06-20')).toBe(true);
    expect(isIsraelDst('2026-08-15')).toBe(true);
  });

  test('correctly identifies transition boundaries in 2026', () => {
    expect(isIsraelDst('2026-03-21')).toBe(false);
    expect(isIsraelDst('2026-03-28')).toBe(true);
    expect(isIsraelDst('2026-10-24')).toBe(true);
    expect(isIsraelDst('2026-10-31')).toBe(false);
  });
});

describe('Chanukah Erev Shabbat & Weekday rules', () => {
  test('calculates Erev Shabbat Chanukah times from Friday shkia', () => {
    // 2025 Miketz (Friday Shkia 16:39 -> Mincha 16:20, Lighting 16:35)
    expect(calculateErevShabbatChanukahTimes(moment('16:39', 'HH:mm'))).toEqual({
      erev_mincha: '16:20',
      erev_chanukah_lighting: '16:35',
    });

    // 2026 Vayeshev & Miketz (Friday Shkia 16:36 -> Mincha 16:15, Lighting 16:30)
    expect(calculateErevShabbatChanukahTimes(moment('16:36', 'HH:mm'))).toEqual({
      erev_mincha: '16:15',
      erev_chanukah_lighting: '16:30',
    });

    // Motzaei Shabbat Chanukah (Tzet HaKochavim 16:56, Tzet HaShabbat 17:15 -> Arvit 17:05)
    expect(calculateMotzashChanukahArvit(moment('16:56', 'HH:mm'), moment('17:15', 'HH:mm'))).toBe('17:05');
  });

  test('formats Markdown and 21-slot MyGabay XMLs for 2026 Vayeshev & Miketz Chanukah weeks', async () => {
    const vayeshev = await calculateTimes({ shabbat: '2026-12-05' });
    expect(vayeshev.is_shabbat_chanukah).toBe(true);
    expect(vayeshev.is_motzash_chanukah).toBe(true);
    expect(vayeshev.erev_mincha).toBe('16:15');
    expect(vayeshev.erev_chanukah_lighting).toBe('16:30');
    expect(vayeshev.motzash_arvit).toBe('17:05');
    expect(vayeshev.is_full_week_chanukah_shacharit).toBe(true);
    expect(vayeshev.week_shacharit_1).toBe('06:05');
    expect(vayeshev.is_full_week_chanukah_evenings).toBe(true);
    expect(vayeshev.week_arvit_2).toBe('17:45');

    const mdVayeshev = formatTimesMarkdown(vayeshev);
    expect(mdVayeshev).toContain('מנחה ערב שבת – 16:15');
    expect(mdVayeshev).toContain('הדלקת נרות חנוכה בבהכ"נ – 16:30');
    expect(mdVayeshev).toContain('ערבית מוצאי שבת – 17:05 (מוקדמת להדלקת נרות)');
    expect(mdVayeshev).toContain('שחרית – 06:05 (חנוכה)');
    expect(mdVayeshev).toContain('(הדלקת נרות חנוכה בין מנחה לערבית)');
    expect(mdVayeshev).toContain('17:45 (לאחר הדלקה בבית)');

    const shabbatXml: any = xml2js(prepareShabbatTimes(vayeshev), { compact: true });
    expect(shabbatXml.ArrayOfTfila.Tfila).toHaveLength(21);

    const weekdayXml: any = xml2js(prepareWeekdayTimes(vayeshev), { compact: true });
    expect(weekdayXml.ArrayOfTfila.Tfila).toHaveLength(21);

    const miketz = await calculateTimes({ shabbat: '2026-12-12' });
    expect(miketz.is_shabbat_chanukah).toBe(true);
    expect(miketz.is_motzash_chanukah).toBe(false);
    expect(miketz.erev_mincha).toBe('16:15');
    expect(miketz.erev_chanukah_lighting).toBe('16:30');
    expect(miketz.motzash_arvit).toBe('17:17');
    // Weekdays following Shabbat Zot Chanukah (3-8 Tevet) are regular non-Chanukah days
    expect(miketz.has_chanukah_shacharit).toBe(false);
    expect(miketz.has_chanukah_evenings).toBe(false);
    expect(miketz.week_shacharit_1).toBe('06:15');
    expect(miketz.week_arvit_2).toBeUndefined();
  }, 20000);
});
