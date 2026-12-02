import { afterEach, describe, expect, it } from 'vitest';
import { getSiteConfig } from './site-config';

describe('site config', () => {
  afterEach(() => {
    delete window.NOODLE_CONFIG;
  });

  it('is empty when no config is loaded', () => {
    expect(getSiteConfig()).toEqual({ sourceUrl: '', hubUrl: '' });
  });

  it('keeps http(s) URLs without a trailing slash and drops anything else', () => {
    window.NOODLE_CONFIG = { sourceUrl: 'https://github.com/acme/noodle/', hubUrl: 'javascript:alert(1)' };
    expect(getSiteConfig()).toEqual({ sourceUrl: 'https://github.com/acme/noodle', hubUrl: '' });
  });
});
