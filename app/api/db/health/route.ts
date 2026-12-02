import { isMongoConfigured, getMongoDb } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isMongoConfigured()) return Response.json({ status: 'unconfigured', connected: false });

  try {
    const db = await getMongoDb();
    await db.command({ ping: 1 }, { timeoutMS: 3000 });
    return Response.json({ status: 'healthy', connected: true });
  } catch {
    return Response.json({ status: 'degraded', connected: false }, { status: 503 });
  }
}
