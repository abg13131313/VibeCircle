/**
 * Input Validation using Zod
 * Prevents injection attacks, malformed data, and database errors
 */

// Note: Install zod with: npm install zod
// For now, providing TypeScript validation until zod is installed

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: string[];
}

/**
 * Validate brand name
 */
export function validateBrandName(name: unknown): ValidationResult<string> {
  if (typeof name !== 'string') {
    return { success: false, errors: ['Brand name must be a string'] };
  }

  const trimmed = name.trim();

  if (trimmed.length === 0) {
    return { success: false, errors: ['Brand name cannot be empty'] };
  }

  if (trimmed.length > 100) {
    return { success: false, errors: ['Brand name cannot exceed 100 characters'] };
  }

  // Block potentially malicious patterns
  const dangerousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+=/i, // onclick=, onload=, etc.
    /data:text\/html/i
  ];

  if (dangerousPatterns.some(pattern => pattern.test(trimmed))) {
    return { success: false, errors: ['Brand name contains invalid characters'] };
  }

  return { success: true, data: trimmed };
}

/**
 * Validate URL
 */
export function validateURL(url: unknown): ValidationResult<string> {
  if (typeof url !== 'string') {
    return { success: false, errors: ['URL must be a string'] };
  }

  const trimmed = url.trim();

  if (trimmed.length === 0) {
    return { success: false, errors: ['URL cannot be empty'] };
  }

  // Ensure URL starts with http:// or https://
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
    // Try adding https://
    const withProtocol = 'https://' + trimmed;
    try {
      new URL(withProtocol);
      return { success: true, data: withProtocol };
    } catch (e) {
      return { success: false, errors: ['Invalid URL format'] };
    }
  }

  // Validate URL format
  try {
    const parsed = new URL(trimmed);

    // Block dangerous protocols
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { success: false, errors: ['Only HTTP and HTTPS URLs are allowed'] };
    }

    // Block localhost/internal IPs (prevent SSRF)
    const hostname = parsed.hostname.toLowerCase();
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname.startsWith('192.168.') ||
      hostname.startsWith('10.') ||
      hostname.startsWith('172.')
    ) {
      return { success: false, errors: ['Internal/localhost URLs are not allowed'] };
    }

    return { success: true, data: trimmed };
  } catch (e) {
    return { success: false, errors: ['Invalid URL format'] };
  }
}

/**
 * Validate email
 */
export function validateEmail(email: unknown): ValidationResult<string> {
  if (typeof email !== 'string') {
    return { success: false, errors: ['Email must be a string'] };
  }

  const trimmed = email.trim().toLowerCase();

  if (trimmed.length === 0) {
    return { success: false, errors: ['Email cannot be empty'] };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!emailRegex.test(trimmed)) {
    return { success: false, errors: ['Invalid email format'] };
  }

  if (trimmed.length > 255) {
    return { success: false, errors: ['Email cannot exceed 255 characters'] };
  }

  return { success: true, data: trimmed };
}

/**
 * Validate budget (number)
 */
export function validateBudget(budget: unknown): ValidationResult<number> {
  if (typeof budget === 'string') {
    budget = parseFloat(budget);
  }

  if (typeof budget !== 'number' || isNaN(budget)) {
    return { success: false, errors: ['Budget must be a valid number'] };
  }

  if (budget < 0) {
    return { success: false, errors: ['Budget cannot be negative'] };
  }

  if (budget > 10000000) {
    return { success: false, errors: ['Budget cannot exceed $10,000,000'] };
  }

  return { success: true, data: Number(budget.toFixed(2)) };
}

/**
 * Validate text field with max length
 */
export function validateText(
  text: unknown,
  maxLength: number = 1000,
  fieldName: string = 'Text'
): ValidationResult<string> {
  if (typeof text !== 'string') {
    return { success: false, errors: [`${fieldName} must be a string`] };
  }

  const trimmed = text.trim();

  if (trimmed.length === 0) {
    return { success: false, errors: [`${fieldName} cannot be empty`] };
  }

  if (trimmed.length > maxLength) {
    return { success: false, errors: [`${fieldName} cannot exceed ${maxLength} characters`] };
  }

  // Sanitize dangerous HTML tags
  const sanitized = trimmed
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/javascript:/gi, '');

  return { success: true, data: sanitized };
}

/**
 * Validate array of strings
 */
export function validateStringArray(
  arr: unknown,
  maxItems: number = 50,
  maxItemLength: number = 200,
  fieldName: string = 'Array'
): ValidationResult<string[]> {
  if (!Array.isArray(arr)) {
    return { success: false, errors: [`${fieldName} must be an array`] };
  }

  if (arr.length === 0) {
    return { success: false, errors: [`${fieldName} cannot be empty`] };
  }

  if (arr.length > maxItems) {
    return { success: false, errors: [`${fieldName} cannot have more than ${maxItems} items`] };
  }

  const validated: string[] = [];
  const errors: string[] = [];

  arr.forEach((item, index) => {
    if (typeof item !== 'string') {
      errors.push(`Item ${index + 1} must be a string`);
      return;
    }

    const trimmed = item.trim();

    if (trimmed.length === 0) {
      errors.push(`Item ${index + 1} cannot be empty`);
      return;
    }

    if (trimmed.length > maxItemLength) {
      errors.push(`Item ${index + 1} cannot exceed ${maxItemLength} characters`);
      return;
    }

    validated.push(trimmed);
  });

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: validated };
}

/**
 * Validate UserInput object
 */
export function validateUserInput(input: any): ValidationResult<any> {
  const errors: string[] = [];

  // Validate campaign name
  if (input.campaign_name) {
    const result = validateText(input.campaign_name, 100, 'Campaign name');
    if (!result.success) {
      errors.push(...(result.errors || []));
    }
  }

  // Validate brand name
  if (input.brand_name) {
    const result = validateBrandName(input.brand_name);
    if (!result.success) {
      errors.push(...(result.errors || []));
    }
  }

  // Validate product
  if (input.product) {
    const productName = validateText(input.product.name, 100, 'Product name');
    if (!productName.success) {
      errors.push(...(productName.errors || []));
    }

    const productUrl = validateURL(input.product.url);
    if (!productUrl.success) {
      errors.push(...(productUrl.errors || []));
    }

    const productDesc = validateText(input.product.one_line_description, 500, 'Product description');
    if (!productDesc.success) {
      errors.push(...(productDesc.errors || []));
    }
  } else {
    errors.push('Product information is required');
  }

  // Validate business
  if (input.business) {
    if (!input.business.industry || typeof input.business.industry !== 'string') {
      errors.push('Industry is required');
    }
    if (!input.business.stage || typeof input.business.stage !== 'string') {
      errors.push('Business stage is required');
    }
    if (!input.business.primary_goal || typeof input.business.primary_goal !== 'string') {
      errors.push('Primary goal is required');
    }
  } else {
    errors.push('Business information is required');
  }

  // Validate target market
  if (input.target_market) {
    if (input.target_market.geography) {
      const geoResult = validateStringArray(input.target_market.geography, 20, 100, 'Geography');
      if (!geoResult.success) {
        errors.push(...(geoResult.errors || []));
      }
    }
  } else {
    errors.push('Target market information is required');
  }

  // Validate budget
  if (input.monthly_budget !== undefined && input.monthly_budget !== null) {
    const budgetResult = validateBudget(input.monthly_budget);
    if (!budgetResult.success) {
      errors.push(...(budgetResult.errors || []));
    }
  }

  // Validate brand identity
  if (input.brand_identity) {
    if (input.brand_identity.brand_values) {
      const valuesResult = validateStringArray(input.brand_identity.brand_values, 10, 50, 'Brand values');
      if (!valuesResult.success) {
        errors.push(...(valuesResult.errors || []));
      }
    }

    if (input.brand_identity.tone_keywords) {
      const toneResult = validateStringArray(input.brand_identity.tone_keywords, 10, 30, 'Tone keywords');
      if (!toneResult.success) {
        errors.push(...(toneResult.errors || []));
      }
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: input };
}

/**
 * Sanitize HTML content (for display only)
 * Note: Use DOMPurify on the client for actual HTML sanitization
 */
export function sanitizeHTML(html: string): string {
  return html
    .replace(/<script[^>]*>.*?<\/script>/gi, '')
    .replace(/<iframe[^>]*>.*?<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, ''); // Remove event handlers
}

/**
 * Validate and sanitize JSONB field size
 */
export function validateJSONSize(
  data: any,
  maxSizeBytes: number = 1048576, // 1MB default
  fieldName: string = 'Data'
): ValidationResult<any> {
  const jsonString = JSON.stringify(data);
  const sizeBytes = new Blob([jsonString]).size;

  if (sizeBytes > maxSizeBytes) {
    return {
      success: false,
      errors: [`${fieldName} exceeds maximum size of ${(maxSizeBytes / 1024).toFixed(0)}KB (current: ${(sizeBytes / 1024).toFixed(0)}KB)`]
    };
  }

  return { success: true, data };
}
