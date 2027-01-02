import { bomb } from '../../test/support/bomb.js';
import { inspectPdf } from './pdf-check.js';

describe('PDF inspection', () => {
  let small: Buffer;
  beforeAll(async () => {
    small = await bomb(1);
  });

  it('stops a file that expands far beyond its size, and reads the next one', async () => {
    expect(await inspectPdf(small, 'a')).toBe('ok');
    const hostile = await bomb(900);
    expect(hostile.length).toBeLessThan(2_000_000);
    expect(await inspectPdf(hostile, 'a')).toBe('broken');
    expect(await inspectPdf(small, 'a')).toBe('ok');
  }, 60_000);

  it('takes one file of a person at a time and keeps the line short', async () => {
    const line = ['a', 'a', 'b', 'c', 'd', 'e', 'f'].map((uploader) =>
      inspectPdf(small, uploader),
    );
    expect(await Promise.all(line)).toEqual([
      'ok',
      'busy',
      'ok',
      'ok',
      'ok',
      'ok',
      'busy',
    ]);
    expect(await inspectPdf(small, 'a')).toBe('ok');
  });

  it('reads the next file after a check that failed', async () => {
    const rss = vi
      .spyOn(process.memoryUsage, 'rss')
      .mockImplementationOnce(() => {
        throw new Error('no memory');
      });
    await expect(inspectPdf(small, 'a')).rejects.toThrow('no memory');
    rss.mockRestore();
    expect(await inspectPdf(small, 'a')).toBe('ok');
  });
});
