import { beforeEach, describe, expect, it } from 'vitest';
import { readRenamedKey } from './local-storage';

describe('readRenamedKey', () => {
  beforeEach(() => localStorage.clear());

  it('moves a value from the legacy key to the new key', () => {
    localStorage.setItem('old', '["a"]');
    expect(readRenamedKey('new', 'old')).toBe('["a"]');
    expect(localStorage.getItem('new')).toBe('["a"]');
    expect(localStorage.getItem('old')).toBeNull();
  });

  it('prefers the new key when both exist', () => {
    localStorage.setItem('old', 'legacy');
    localStorage.setItem('new', 'current');
    expect(readRenamedKey('new', 'old')).toBe('current');
  });

  it('returns null when neither key exists', () => {
    expect(readRenamedKey('new', 'old')).toBeNull();
  });
});
