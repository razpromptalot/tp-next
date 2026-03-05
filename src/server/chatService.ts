import { normalizeProject } from '../shared/planning';
import { chatPlanRequestSchema } from '../shared/schema';
import type { ChatPlanResponse } from '../shared/types';
import { logError, logInfo } from './logger';
import { runFallbackPlanner } from './fallbackPlanner';
import { runOpenAIPlanner } from './openaiPlanner';

export async function resolveChatPlan(input: unknown): Promise<ChatPlanResponse> {
  const request = chatPlanRequestSchema.parse(input);
  const normalizedProject = normalizeProject(request.project);
  const requestId = crypto.randomUUID();

  try {
    const aiResponse = await runOpenAIPlanner(request.message, normalizedProject);
    if (aiResponse) {
      logInfo('chat_plan_resolved', { requestId, mode: aiResponse.mode });
      return {
        ...aiResponse,
        project: normalizeProject(aiResponse.project),
      };
    }
  } catch (error) {
    logError('chat_plan_openai_failed', {
      requestId,
      error: error instanceof Error ? error.message : 'unknown_error',
    });
  }

  const fallback = runFallbackPlanner(request.message, normalizedProject);
  logInfo('chat_plan_resolved', { requestId, mode: fallback.mode });
  return {
    ...fallback,
    project: normalizeProject(fallback.project),
  };
}

