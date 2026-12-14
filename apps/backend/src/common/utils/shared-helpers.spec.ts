import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { emptyToNull, queryBoolean, trim } from '../dto/transforms.js';
import { pickLocale } from './locale.utils.js';
import { entityMessage, notFound } from './messages.utils.js';
import { average2, round2 } from './number.utils.js';
import { activeCondition } from './query.utils.js';
import { questionAverageSelects } from '../../modules/evaluations/evaluation-questions.js';
import type { I18nService } from '@nestjs/i18n';

class SampleDto {
  @trim() name: unknown;
  @emptyToNull() phone: unknown;
  @queryBoolean() isActive: unknown;
}

/** Fake i18n that echoes the key and its args, so the helpers' calls are visible in the output. */
const i18n = {
  translate: (key: string, options?: { args?: Record<string, unknown> }) =>
    options?.args ? `${key}(${JSON.stringify(options.args)})` : key,
} as unknown as I18nService;

describe('DTO transforms', () => {
  it('trims strings and leaves other values alone', () => {
    expect(plainToInstance(SampleDto, { name: '  Ali  ' }).name).toBe('Ali');
    expect(plainToInstance(SampleDto, { name: 5 }).name).toBe(5);
  });

  it('turns empty strings into null', () => {
    expect(plainToInstance(SampleDto, { phone: '' }).phone).toBeNull();
    expect(plainToInstance(SampleDto, { phone: 77 }).phone).toBe(77);
  });

  it('parses query-string booleans from the raw value', () => {
    expect(plainToInstance(SampleDto, { isActive: 'true' }).isActive).toBe(true);
    expect(plainToInstance(SampleDto, { isActive: 'false' }).isActive).toBe(false);
    expect(plainToInstance(SampleDto, { isActive: 'maybe' }).isActive).toBe('maybe');
  });
});

describe('message helpers', () => {
  it('builds the created/updated/deleted message with the translated entity name', () => {
    expect(entityMessage(i18n, 'created', 'course')).toBe('messages.created({"entity":"messages.entities.course"})');
  });

  it('builds a 404 with errorCode NOT_FOUND', () => {
    const error = notFound(i18n, 'professor');
    expect(error.getStatus()).toBe(404);
    expect(error.message).toBe('errors.notFound({"entity":"messages.entities.professor"})');
  });
});

describe('number helpers', () => {
  it('rounds to two decimals', () => {
    expect(round2(7.456)).toBe(7.46);
    expect(round2(8)).toBe(8);
  });

  it('averages to two decimals and returns 0 for no values', () => {
    expect(average2([7, 8, 8])).toBe(7.67);
    expect(average2([])).toBe(0);
  });
});

describe('SQL helpers', () => {
  it('treats NULL is_active as active', () => {
    expect(activeCondition('tp')).toBe('(tp.is_active = TRUE OR tp.is_active IS NULL)');
  });

  it('selects one average per question', () => {
    const selects = questionAverageSelects('e');
    expect(selects).toHaveLength(15);
    expect(selects[0]).toBe('AVG(e.ev_q_1) AS q1');
    expect(selects[14]).toBe('AVG(e.ev_q_15) AS q15');
  });
});

describe('pickLocale', () => {
  it('picks the highest-weighted supported language', () => {
    expect(pickLocale('fr-FR,ar;q=0.8,en;q=0.5')).toBe('ar');
    expect(pickLocale(undefined)).toBe('en');
    expect(pickLocale('de')).toBe('en');
  });
});
