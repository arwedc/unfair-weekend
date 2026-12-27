import { connection } from 'next/server';
import { loadStart } from '@/lib/launch/start';
import { storeFor } from '@/lib/launch/stores';

/**
 * Ein Link für jedes Handy: Dorthin führt der QR-Code auf der Startseite. Er schickt in den Store,
 * der zum Gerät passt. Ohne passenden Store und vor dem Start geht es zur Startseite.
 */
export async function GET(request: Request): Promise<Response> {
  await connection();
  const { open, stores } = await loadStart();
  const store = storeFor(request.headers.get('user-agent') ?? '');
  return new Response(null, {
    status: 307,
    headers: {
      Location: (open && store && stores?.[store]) || '/',
      'Cache-Control': 'no-store',
      Vary: 'User-Agent',
    },
  });
}
