/**
 * Shared JSON Extraction & Validation Utilities
 * Single implementation used by both frontend services and backend API endpoints
 */

/**
 * Escape control characters that appear inside JSON string values.
 * Uses a state machine so that control chars in JSON whitespace (outside strings)
 * are left untouched — only chars inside quoted string values are escaped.
 */
function escapeControlCharsInJSON(str: string): string {
  let result = '';
  let inString = false;
  let i = 0;

  while (i < str.length) {
    const ch = str[i];
    const code = str.charCodeAt(i);

    if (inString) {
      if (ch === '\\') {
        // Escape sequence — copy the backslash and the next char verbatim
        result += ch;
        i++;
        if (i < str.length) {
          result += str[i];
          i++;
        }
        continue;
      }
      if (ch === '"') {
        // End of string
        inString = false;
        result += ch;
        i++;
        continue;
      }
      if (code < 0x20) {
        // Raw control character inside a string value — must be escaped
        switch (code) {
          case 0x08: result += '\\b'; break; // backspace
          case 0x09: result += '\\t'; break; // tab
          case 0x0A: result += '\\n'; break; // newline
          case 0x0C: result += '\\f'; break; // form feed
          case 0x0D: result += '\\r'; break; // carriage return
          default:   result += `\\u${code.toString(16).padStart(4, '0')}`; break;
        }
        i++;
        continue;
      }
    } else if (ch === '"') {
      inString = true;
    }

    result += ch;
    i++;
  }

  return result;
}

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
      // continue — try the control-char fix on the code block content too
      try {
        return JSON.parse(escapeControlCharsInJSON(codeBlockMatch[1].trim()));
      } catch (_2) {
        // continue
      }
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
      // Fix 1: remove trailing commas only, then escape control chars inside strings
      // (escapeControlCharsInJSON preserves newlines outside strings as valid whitespace)
      const withoutTrailingCommas = jsonStr.replace(/,(\s*[}\]])/g, '$1');
      const fixedControlChars = escapeControlCharsInJSON(withoutTrailingCommas);

      try {
        return JSON.parse(fixedControlChars);
      } catch (_2) {
        // Fix 2: also strip any remaining non-printable chars outside the string range
        const stripped = fixedControlChars.replace(/[\u007F-\u009F]/g, '');
        try {
          return JSON.parse(stripped);
        } catch (_3) {
          // continue
        }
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
