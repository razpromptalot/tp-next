import type { Handler } from '@netlify/functions';
import { ZodError } from 'zod';

import { resolveChatPlan } from '../../src/server/chatService';
import { logError } from '../../src/server/logger';

const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const response = await resolveChatPlan(body);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(response),
    };
  } catch (error) {
    logError('chat_plan_failed', {
      error: error instanceof Error ? error.message : 'unknown_error',
    });

    if (error instanceof ZodError) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Validation failed', details: error.flatten() }),
      };
    }

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Unexpected server error' }),
    };
  }
};

