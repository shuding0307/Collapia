"use server"

// 새 브랜드 페이지 만들기 (API 3-4 createOrganization). 대행하는 브랜드의 페이지가 아직 없을 때 매니저가 만든다.
// 미인증·owner 없음으로 시작하고 만든 사람을 기록한다 (policy/brand-verification 브랜드 넘겨받기).

// create_organization RPC: slug 를 만들고 브랜드(미인증)와 나(담당 매니저) 연결을 한 번에 만든다. 같은 이름의 인증된 브랜드가 있으면 CONFLICT.
// 대표 권한 동의 시각: 사용자에게는 쓰기 권한이 없어서 service role 로 남긴다

import { getTranslations } from "next-intl/server"

import { isVerifiedOrgName } from "@/entities/org"
import { getViewer } from "@/entities/viewer"
import { createSupabaseAdminClient } from "@/shared/api/supabase/admin"
import { createSupabaseServerClient } from "@/shared/api/supabase/server"
import { fail, isUuid, ok, type ActionResult } from "@/shared/lib"

import { validateNewBrand, type NewBrandInput } from "../model/validate"
export async function createBrand(
  input: NewBrandInput,
): Promise<ActionResult<{ name: string }>> {
  const [tErrors, t, viewer] = await Promise.all([
    getTranslations("errors"),
    getTranslations("newBrand.errors"),
    getViewer(),
  ])
  if (!viewer) return fail("UNAUTHENTICATED", tErrors("UNAUTHENTICATED"))
  if (
    viewer.role !==
    "manager"
  )
    return fail("FORBIDDEN", tErrors("FORBIDDEN"))

  const issues = validateNewBrand(input)
  if (!issues.name && (await isVerifiedOrgName(input.name))) {
    issues.name = { code: "brandNameTaken" }
  }
  if (
    Object.keys(issues).length >
    0
  ) {
    const fieldErrors = Object.fromEntries(
      Object.entries(issues).map(([field, issue]) => [
        field,
        t(issue.code, issue.params),
      ]),
    )
    return fail("VALIDATION_FAILED", tErrors("VALIDATION_FAILED"), fieldErrors)
  }
  if (!isUuid(viewer.id)) return ok({ name: input.name.trim() })
  const supabase = await createSupabaseServerClient()
  const { data: orgId, error } = await supabase.rpc("create_organization", {
    p_name: input.name.trim(),
    p_website:
      input.website.trim() ||
      undefined,
    p_industry:
      input.industry ||
      undefined,
    p_country:
      input.country ||
      undefined,
  })
  if (error) {
    if (
      error.message ===
      "CONFLICT"
    ) {
      return fail("VALIDATION_FAILED", tErrors("VALIDATION_FAILED"), {
        name: t("brandNameTaken"),
      })
    }
    return fail("INTERNAL", tErrors("INTERNAL"))
  }
  if (orgId) {
    await createSupabaseAdminClient()
      .from("organizations")
      .update({ authority_ack_at: new Date().toISOString() })
      .eq("id", orgId)
  }
  return ok({ name: input.name.trim() })
}
