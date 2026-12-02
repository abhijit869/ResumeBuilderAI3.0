import { NextResponse } from 'next/server';
import {
  FEATURE_MATRIX,
  ASSET_LICENSE_MANIFEST,
} from '@/lib/feature-matrix-and-assets';
import { runSecurityAuditReport } from '@/lib/security-utils';

export const dynamic = 'force-dynamic';

export async function GET() {
  const securityAudit = runSecurityAuditReport();
  return NextResponse.json({
    ok: true,
    securityAudit,
    reaEngine: {
      brandIdentity: 'ResumeBuilderAi 3.0 (Original First-Party Brand & Code-Rendered Templates)',
      featureMatrix: FEATURE_MATRIX,
      assetLicenseManifest: ASSET_LICENSE_MANIFEST,
    },
  });
}
