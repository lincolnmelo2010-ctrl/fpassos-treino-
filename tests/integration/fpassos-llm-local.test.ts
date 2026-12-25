import { createServer } from 'node:http';
import { once } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { db } from '@/lib/db';
import { getCurrentUserId } from '@/lib/auth';
import { EXERCISE_CATALOG } from '@/lib/exercise-catalog';
import { demoAnswer } from '@/lib/llm/demo';
import type { LlmMessage } from '@/lib/llm/types';
import { POST as debrief } from '@/app/api/coach/route';
import { POST as chat } from '@/app/api/coach/chat/route';
import { POST as generate } from '@/app/api/programs/generate/route';
import { POST as today } from '@/app/api/coach/today/route';

vi.mock('@/lib/auth', () => ({ getCurrentUserId: vi.fn() }));

type WireRequest = {
  model: string;
  messages: Array<{ role: 'system' | LlmMessage['role']; content: string }>;
  stream?: boolean;
};
const request = (path: string, data?: unknown) =>
  new Request(`http://test.local${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: 'gymcoach.locale=pt' },
    ...(data === undefined ? {} : { body: JSON.stringify(data) }),
  });

describe('FPassos Portuguese provider HTTP contract', () => {
  it('uses the real compatible adapter against a loopback-only fixture, with no paid API', async () => {
    const calls: Array<{ path?: string; auth?: string; body: WireRequest }> = [];
    // This server is not an AI. Its deterministic responses exercise actual
    // HTTP, SSE, validation and persistence without credentials or external calls.
    const server = createServer(async (req, res) => {
      try {
        let raw = '';
        for await (const chunk of req) raw += chunk.toString();
        const body = JSON.parse(raw) as WireRequest;
        calls.push({ path: req.url, auth: req.headers.authorization, body });
        const system = body.messages.find((m) => m.role === 'system')?.content ?? '';
        const messages = body.messages.filter((m): m is LlmMessage => m.role !== 'system');
        const isToday = messages.some((m) => m.content.startsWith("Plan today's session."));
        const text = demoAnswer({
          system,
          messages,
          locale: 'pt',
          ...(isToday ? { task: 'today-workout' as const } : {}),
        });
        if (body.stream) {
          res.writeHead(200, { 'Content-Type': 'text/event-stream' });
          res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\ndata: [DONE]\n\n`);
        } else {
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ model: 'fixture-local', choices: [{ message: { role: 'assistant', content: text }, finish_reason: 'stop' }] }));
        }
      } catch {
        res.writeHead(500);
        res.end('fixture error');
      }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    try {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Fixture did not bind TCP');
      vi.stubEnv('LLM_PROVIDER', 'openai-compatible');
      vi.stubEnv('OPENAI_COMPATIBLE_BASE_URL', `http://127.0.0.1:${address.port}/v1`);
      vi.stubEnv('OPENAI_COMPATIBLE_MODEL', 'fixture-local');
      vi.stubEnv('OPENAI_COMPATIBLE_API_KEY', 'fixture-not-a-real-key');
      const user = await db.user.create({
        data: {
          email: 'fpassos-provider@test.dev',
          passwordHash: 'test-only',
          exercises: { createMany: { data: EXERCISE_CATALOG } },
        },
      });
      vi.mocked(getCurrentUserId).mockResolvedValue(user.id);

      const weekly = await debrief(request('/api/coach'));
      expect(weekly.status).toBe(200);
      const summary = await weekly.json();
      expect(summary.modelUsed).toBe('fixture-local');
      expect(summary.response).toContain('Resumo semanal');
      expect(await db.coachSession.findUnique({ where: { id: summary.id } })).toMatchObject({ userId: user.id, response: summary.response });

      const conversation = await chat(request('/api/coach/chat', { message: 'Como melhorar o supino?' }));
      expect(conversation.status).toBe(200);
      const answer = await conversation.text();
      expect(answer).toContain('supino');
      const conversationId = conversation.headers.get('x-conversation-id')!;
      expect(await db.message.findFirst({ where: { conversationId, role: 'ASSISTANT' } })).toMatchObject({ content: answer });

      const draft = await generate(request('/api/programs/generate', { goal: 'Treino para hipertrofia três vezes por semana' }));
      expect(draft.status).toBe(200);
      expect((await draft.json()).program.phase).toBe('Hipertrofia');
      const session = await today(request('/api/coach/today', { minutes: 45, focus: 'FULL_BODY' }));
      expect(session.status).toBe(200);
      expect((await session.json()).workout.name).toBe('Corpo inteiro - 45 min');

      expect(calls).toHaveLength(4);
      for (const call of calls) {
        expect(call.path).toBe('/v1/chat/completions');
        expect(call.auth).toBe('Bearer fixture-not-a-real-key');
        expect(call.body.model).toBe('fixture-local');
        expect(call.body.messages[0]?.content).toContain('Brazilian Portuguese');
        // Locale/task are only internal metadata, never API wire fields.
        expect(call.body).not.toHaveProperty('locale');
        expect(call.body).not.toHaveProperty('task');
      }
      expect(calls[1]?.body.stream).toBe(true);
      expect(await db.program.count({ where: { userId: user.id } })).toBe(0);
      expect(await db.session.count({ where: { userId: user.id } })).toBe(0);
    } finally {
      vi.unstubAllEnvs();
      vi.mocked(getCurrentUserId).mockReset();
      server.closeAllConnections();
      await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
    }
  });
});
