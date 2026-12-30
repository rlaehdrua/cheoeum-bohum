// AI 서버(scripts/ai-server.mjs)와 이야기하는 곳. 서버가 없으면 AI 기능은 화면에 나오지 않아요.
import { useEffect, useState } from 'react';

/** 배포한 앱에서는 주소를 따로 정했을 때만 연결해요. 주소일 뿐이고 API 키가 아니에요. */
const AI_URL = process.env.EXPO_PUBLIC_AI_URL ?? (__DEV__ ? 'http://localhost:8788' : '');

export const MAX_TEXT = 1000;
export const AI_NOTICE =
  '쓴 내용은 답을 만들기 위해 AI(Claude)로 전송돼요. 앱 서버에는 저장하지 않지만 AI 회사가 최대 30일 보관할 수 있어요. 이름·연락처는 쓰지 말고, 건강 정보는 알려도 괜찮을 때만 써 주세요.';

export interface Line {
  role: 'user' | 'ai';
  text: string;
}

export function useAiReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!AI_URL) return;
    let stopped = false;
    fetch(`${AI_URL}/ai`)
      .then((r) => !stopped && setReady(r.ok))
      .catch(() => {});
    return () => {
      stopped = true;
    };
  }, []);
  return ready;
}

async function post(path: string, body: unknown): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(AI_URL + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('AI 서버에 연결하지 못했어요.');
  }
  const json = (await res.json().catch(() => null)) as { error?: string } | null;
  if (!res.ok) throw new Error(json?.error ?? 'AI 답을 받지 못했어요.');
  return json;
}

export const askAnalyze = (text: string) => post('/ai/analyze', { text });
export const askSimulate = (context: string, transcript: Line[]) => post('/ai/simulate', { context, transcript });
export const askRecommend = (context: string) => post('/ai/recommend', { context });
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'AI 답을 받지 못했어요.');
