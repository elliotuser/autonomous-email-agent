import { parseReplyResponse, extractTaskDescription } from '../../src/email/email-parser';
import { EmailMessage } from '../../src/types';

describe('email-parser', () => {
  describe('parseReplyResponse', () => {
    it('should parse YES response', () => {
      expect(parseReplyResponse('YES')).toBe('YES');
      expect(parseReplyResponse('yes')).toBe('YES');
      expect(parseReplyResponse('Y')).toBe('YES');
      expect(parseReplyResponse('Yes please')).toBe('YES');
    });

    it('should parse NO response', () => {
      expect(parseReplyResponse('NO')).toBe('NO');
      expect(parseReplyResponse('no')).toBe('NO');
      expect(parseReplyResponse('N')).toBe('NO');
    });

    it('should parse ASK response', () => {
      expect(parseReplyResponse('ASK')).toBe('ASK');
      expect(parseReplyResponse('ask')).toBe('ASK');
      expect(parseReplyResponse('ask for clarification')).toBe('ASK');
    });

    it('should return null for invalid response', () => {
      expect(parseReplyResponse('maybe')).toBeNull();
      expect(parseReplyResponse('not sure')).toBeNull();
    });
  });

  describe('extractTaskDescription', () => {
    it('should combine subject and body', () => {
      const email: EmailMessage = {
        from: 'test@example.com',
        subject: 'Fix the bug',
        body: 'The feature is broken',
        date: new Date(),
        uid: 1,
      };

      const description = extractTaskDescription(email);
      expect(description).toContain('Fix the bug');
      expect(description).toContain('The feature is broken');
    });

    it('should limit body to 2000 chars', () => {
      const email: EmailMessage = {
        from: 'test@example.com',
        subject: 'Test',
        body: 'x'.repeat(5000),
        date: new Date(),
        uid: 1,
      };

      const description = extractTaskDescription(email);
      expect(description.length).toBeLessThanOrEqual(2020); // subject + body limit
    });
  });
});
