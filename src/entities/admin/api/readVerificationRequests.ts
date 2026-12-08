import 'server-only';

import { createSupabaseAdminClient } from '@/shared/api/supabase/admin';
import { signEvidenceUrls } from '@/shared/api/uploads/evidence.server';

import type {
  VerificationMethod,
  VerificationRequest,
  VerificationStatus,
} from '../model/verification';

function toSeoulDay(iso: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

function hostOf(website: string | null) {
  try {
    return website ? new URL(website).hostname.replace(/^www\./, '') : null;
  } catch {
    return null;
  }
}

const METHODS: Record<string, VerificationMethod | null> = {
  domain_email: 'domainEmail',
  business_registration: 'businessLicense',
  other_proof: 'other',
  brand_invite: null,
};

type Row = {
  id: string;
  org_id: string;
  methods: string[];
  evidence_paths: string[];
  email_domain: string | null;
  status: 'pending' | 'approved' | 'rejected' | 'needs_info' | 'revoked';
  approved_via: 'admin' | 'domain_auto' | null;
  post_reviewed_at: string | null;
  review_note: string | null;
  created_at: string;
  updated_at: string;
  organizations: { name: string; website: string | null; verified_domain: string | null } | null;
  profiles: {
    display_name: string | null;
    account_type: string | null;
    created_at: string;
    manager_profiles: { agency_name: string | null } | null;
  } | null;
};

function statusOf(row: Row): VerificationStatus {
  if (row.status === 'needs_info') return 'info_requested';
  if (row.status === 'approved') {
    return row.approved_via === 'domain_auto' && !row.post_reviewed_at
      ? 'auto_approved'
      : 'approved';
  }
  return row.status;
}

const SELECT = `id, org_id, methods, evidence_paths, email_domain, status, approved_via, post_reviewed_at, review_note, created_at, updated_at,
  organizations(name, website, verified_domain),
  profiles!verification_requests_submitted_by_fkey(display_name, account_type, created_at, manager_profiles(agency_name))`;

// A2 인증 승인: 인증 신청 목록 (최신순). 증빙은 관리자만 읽는 버킷이라 service role 로 읽고, 부르는 쪽(관리자 화면)이 관리자인지 먼저 확인한다.
// 증빙 파일은 5분짜리 서명 URL 을 붙인다. 공고 수·신고 수는 그 브랜드의 게시 중 공고·브랜드 신고 수.
export async function readVerificationRequests(filter?: {
  id: string;
}): Promise<VerificationRequest[]> {
  const supabase = createSupabaseAdminClient();
  let query = supabase
    .from('verification_requests')
    .select(SELECT)
    .order('created_at', { ascending: false })
    .limit(500);
  if (filter) query = query.eq('id', filter.id);
  const { data } = await query;
  const rows = (data ?? []) as unknown as Row[];
  if (rows.length === 0) return [];

  const orgIds = [...new Set(rows.map((row) => row.org_id))];
  const paths = rows.flatMap((row) => row.evidence_paths);
  const [jobs, reports, signed] = await Promise.all([
    supabase.from('jobs').select('org_id').in('org_id', orgIds).eq('status', 'open'),
    supabase.from('reports').select('target_id').in('target_id', orgIds),
    signEvidenceUrls(paths),
  ]);
  const urls = new Map(paths.map((path, index) => [path, signed[index] ?? null]));
  const count = (list: { [key: string]: string }[] | null, key: string, id: string) =>
    (list ?? []).filter((item) => item[key] === id).length;

  return rows.map((row) => {
    const applicant = row.profiles;
    const isManager = applicant?.account_type === 'manager';
    const org = row.organizations;
    const status = statusOf(row);
    return {
      id: row.id,
      applicantName: applicant?.display_name ?? '',
      applicantOrg: isManager
        ? (applicant?.manager_profiles?.agency_name ?? null)
        : (org?.name ?? null),
      applicantType: isManager ? 'manager' : 'company',
      brandName: org?.name ?? '',
      brandDomain: org?.verified_domain ?? hostOf(org?.website ?? null),
      methods: row.methods.flatMap((method) => {
        const mapped = METHODS[method];
        return mapped ? [mapped] : [];
      }),
      email: row.email_domain,
      isEmailCodeVerified: false,
      autoApprovalBlock: null,
      joinedOn: applicant ? toSeoulDay(applicant.created_at) : '',
      requestedOn: toSeoulDay(row.created_at),
      openJobCount: count(jobs.data, 'org_id', row.org_id),
      reportCount: count(reports.data, 'target_id', row.org_id),
      attachments: row.evidence_paths.map((path) => ({
        id: path,
        name: path.split('/').pop() ?? path,
        kind: path.endsWith('.pdf') ? 'pdf' : 'image',
        url: urls.get(path) ?? null,
      })),
      status,
      decidedOn: status === 'pending' ? null : toSeoulDay(row.updated_at),
      message: row.review_note,
    };
  });
}
