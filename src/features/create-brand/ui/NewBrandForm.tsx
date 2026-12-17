"use client"

// 새 브랜드 등록: 이름·웹사이트·업종·국가. 만들면 미인증 브랜드로 시작하고 바로 공고를 올릴 수 있다.

import { BadgeCheck } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState, useTransition } from "react"

import { PROFILE_COUNTRY_OPTIONS } from "@/entities/creator"
import { INDUSTRY_KEYS } from "@/entities/org"
import { Link } from "@/shared/i18n"
import {
  Button,
  buttonStyles,
  Card,
  Checkbox,
  Field,
  Input,
  Notice,
  Select,
} from "@/shared/ui"

import { createBrand } from "../api/createBrand.action"
import { NEW_BRAND_LIMITS } from "../model/validate"

interface Props {
  defaultCountry: string
}
export function NewBrandForm({ defaultCountry }: Props) {
  const t = useTranslations("newBrand")
  const tIndustry = useTranslations("onboarding.industries")
  const locale = useLocale()
  const regionNames = new Intl.DisplayNames(locale, { type: "region" })
  const [name, setName] = useState("")
  const [website, setWebsite] = useState("")
  const [industry, setIndustry] = useState("")
  const [country, setCountry] = useState(defaultCountry)
  const [representativeAck, setRepresentativeAck] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState("")
  const [created, setCreated] = useState("")
  const [isPending, startTransition] = useTransition()

  function clearError(field: string) {
    setErrors((current) => {
      const rest = { ...current }
      delete rest[field]
      return rest
    })
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    startTransition(async () => {
      const result = await createBrand({
        name,
        website,
        industry,
        country,
        representativeAck,
      })
      if (result.ok) setCreated(result.data.name)
      else {
        setErrors(result.fieldErrors ?? {})
        setMessage(result.message)
      }
    })
  }

  if (created) {
    return (
      <Card as="section" aria-live="polite" className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <BadgeCheck
            aria-hidden
            size={24}
            strokeWidth={1.5}
            className="mt-0.5 shrink-0"
          />
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-neutral-900">
              {t("created.title", { name: created })}
            </h2>
            <p className="text-sm leading-relaxed text-neutral-600">
              {t("created.body")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/studio/jobs/new"
            className={buttonStyles({ variant: "primary" })}
          >
            {t("created.postJob")}
          </Link>
          <Link href="/me/verify" className={buttonStyles()}>
            {t("created.verify")}
          </Link>
        </div>
      </Card>
    )
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-5 rounded-card border border-neutral-200 bg-neutral-0 p-6"
    >
      {message && <Notice tone="warning">{message}</Notice>}
      <Field
        label={t("name")}
        htmlFor="new-brand-name"
        error={errors.name}
        hint={t("nameHint")}
        isRequired
      >
        <Input
          id="new-brand-name"
          value={name}
          maxLength={NEW_BRAND_LIMITS.name}
          autoComplete="off"
          onChange={(event) => {
            setName(event.target.value)
            clearError("name")
          }}
        />
      </Field>
      <Field
        label={t("website")}
        htmlFor="new-brand-website"
        error={errors.website}
        hint={t("websiteHint")}
        isRequired
      >
        <Input
          id="new-brand-website"
          type="url"
          inputMode="url"
          value={website}
          placeholder="https://"
          onChange={(event) => {
            setWebsite(event.target.value)
            clearError("website")
          }}
        />
      </Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field
          label={t("industry")}
          htmlFor="new-brand-industry"
          error={errors.industry}
          isRequired
        >
          <Select
            id="new-brand-industry"
            value={industry}
            onChange={(event) => {
              setIndustry(event.target.value)
              clearError("industry")
            }}
          >
            <option value="">{t("industryPlaceholder")}</option>
            {INDUSTRY_KEYS.map((key) => (
              <option key={key} value={key}>
                {tIndustry(key)}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label={t("country")}
          htmlFor="new-brand-country"
          error={errors.country}
          isRequired
        >
          <Select
            id="new-brand-country"
            value={country}
            onChange={(event) => setCountry(event.target.value)}
          >
            {PROFILE_COUNTRY_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {regionNames.of(code)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <Checkbox
          label={t("representativeAck")}
          checked={representativeAck}
          aria-invalid={errors.representativeAck ? true : undefined}
          onChange={(event) => {
            setRepresentativeAck(event.target.checked)
            clearError("representativeAck")
          }}
        />
        {errors.representativeAck && (
          <p role="alert" className="text-xs text-danger">
            {errors.representativeAck}
          </p>
        )}
      </div>
      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Link href="/me/brands" className={buttonStyles()}>
          {t("cancel")}
        </Link>
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? t("submitting") : t("submit")}
        </Button>
      </div>
    </form>
  )
}
