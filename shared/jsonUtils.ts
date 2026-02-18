/**
 * Shared JSON Extraction & Validation Utilities
 * Single implementation used by both frontend services and backend API endpoints
 */

/**
 * Extract and parse JSON from an AI response string.
 * Handles code blocks, brace extraction, trailing commas, control characters,
 * and falls back to structured markdown parsing.
 */
export const extractJSON = (text: string): any => {
  // 1. Direct parse
  try {
    return JSON.parse(text);
  } catch (_) {
    // continue
  }

  // 2. Code block extraction (```json ... ``` or ``` ... ```)
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim());
    } catch (_) {
      // continue
    }
  }

  // 3. Brace extraction (first { to last })
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');

  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const jsonStr = text.substring(firstBrace, lastBrace + 1);

    try {
      return JSON.parse(jsonStr);
    } catch (_) {
      // Attempt common fixes
      const fixed = jsonStr
        .replace(/,(\s*[}\]])/g, '$1')            // Remove trailing commas
        .replace(/[\u0000-\u001F\u007F-\u009F]/g, '') // Remove control characters
        .replace(/\n/g, '\\n')
        .replace(/\r/g, '\\r')
        .replace(/\t/g, '\\t');

      try {
        return JSON.parse(fixed);
      } catch (_) {
        // continue
      }
    }
  }

  // 4. Array extraction (first [ to last ])
  const firstBracket = text.indexOf('[');
  const lastBracket = text.lastIndexOf(']');

  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    const jsonStr = text.substring(firstBracket, lastBracket + 1);
    try {
      return JSON.parse(jsonStr);
    } catch (_) {
      // continue
    }
  }

  // 5. Last resort: structured markdown → JSON
  const lines = text.split('\n').filter(l => l.trim());
  if (lines.length > 0) {
    const sections: Record<string, string[]> = {};
    let currentSection = 'summary';
    sections[currentSection] = [];

    for (const line of lines) {
      const headerMatch = line.match(/^\*\*(.+?)\*\*:?\s*$/);
      if (headerMatch) {
        currentSection = headerMatch[1]
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_|_$/g, '');
        sections[currentSection] = [];
      } else {
        const bulletContent = line.replace(/^[\s*•\-]+/, '').trim();
        if (bulletContent) {
          sections[currentSection] = sections[currentSection] || [];
          sections[currentSection].push(bulletContent);
        }
      }
    }

    const totalItems = Object.values(sections).reduce((sum, arr) => sum + arr.length, 0);
    if (totalItems > 0) {
      return sections;
    }
  }

  throw new Error('No valid JSON found in response');
};

/**
 * Validate that an agent response is a non-null object.
 */
export const validateAgentResponse = (agentId: string, result: any): boolean => {
  if (!result) {
    console.error(`${agentId} returned null/undefined`);
    return false;
  }

  if (typeof result !== 'object') {
    console.error(`${agentId} returned non-object:`, typeof result);
    return false;
  }

  return true;
};
