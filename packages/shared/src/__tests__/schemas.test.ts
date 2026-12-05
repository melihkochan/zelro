import { describe, expect, it } from 'vitest';
import {
  checkGroupCreationEntitlement,
  emailSchema,
  firstNameSchema,
  generateInviteCode,
  inviteCodeSchema,
  lastNameSchema,
  usernameSchema,
} from '../index';

describe('anti-troll identity & invite schemas', () => {
  it('accepts valid real human names with Turkish & Unicode letters', () => {
    expect(firstNameSchema.parse('  Melih  ')).toBe('Melih');
    expect(lastNameSchema.parse('Öztürk-Yılmaz')).toBe('Öztürk-Yılmaz');
  });

  it('rejects troll symbols, numbers, emojis, or zero-width characters in names', () => {
    expect(() => firstNameSchema.parse('Melih123')).toThrow();
    expect(() => firstNameSchema.parse('Admin🔥')).toThrow();
    expect(() => firstNameSchema.parse('A\u200BB')).toThrow();
    expect(() => lastNameSchema.parse('X')).toThrow();
  });

  it('rejects reserved or malformed usernames', () => {
    expect(usernameSchema.parse('melih_dev')).toBe('melih_dev');
    expect(() => usernameSchema.parse('admin')).toThrow();
    expect(() => usernameSchema.parse('zelro')).toThrow();
    expect(() => usernameSchema.parse('bad..name')).toThrow();
    expect(() => usernameSchema.parse('9starts_digit')).toThrow();
  });

  it('blocks disposable temporary email domains', () => {
    expect(emailSchema.parse('Melih@gmail.com')).toBe('melih@gmail.com');
    expect(() => emailSchema.parse('troll@mailinator.com')).toThrow(/Disposable/);
    expect(() => emailSchema.parse('spam@yopmail.com')).toThrow(/Disposable/);
  });

  it('generates valid unambiguous ZLR-XXXXXX invite codes', () => {
    const code = generateInviteCode();
    expect(inviteCodeSchema.parse(code)).toBe(code);
  });
});

describe('Free vs Pro plan entitlements', () => {
  it('allows up to 5 active groups on free tier and blocks the 6th', () => {
    expect(checkGroupCreationEntitlement('free', 4)).toEqual({
      allowed: true,
      limit: 5,
      currentCount: 4,
    });

    expect(checkGroupCreationEntitlement('free', 5)).toEqual({
      allowed: false,
      code: 'PLAN_LIMIT_REACHED',
      upgradeRequired: true,
      limit: 5,
      currentCount: 5,
    });
  });

  it('allows unlimited active groups on pro tier', () => {
    expect(checkGroupCreationEntitlement('pro', 25)).toEqual({
      allowed: true,
      limit: null,
      currentCount: 25,
    });
  });
});
