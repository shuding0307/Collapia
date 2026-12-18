'use client';

import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { uploadEvidence } from '@/shared/api/uploads/evidence.client';
import type { ImageUploadError } from '@/shared/api/uploads/image.client';
import { Link } from '@/shared/i18n';
import {
  Badge,
  Button,
  buttonStyles,
  Card,
  Field,
  FieldGroup,
  Input,
  Notice,
  Radio,
  StepIndicator,
  Textarea,
} from '@/shared/ui';

import {
  confirmDomainCode,
  requestDomainCode,
  submitVerification,
} from '../api/verifyBrand.action';
import {
  VERIFY_LIMITS,
  VERIFY_METHODS,
  VERIFY_ROLES,
  type FileMeta,
  type VerifyBrandOption,
  type VerifyMethod,
  type VerifyOutcome,
} from '../model/types';

import { FileDrop } from './FileDrop';
import { MethodCard } from './MethodCard';
import { VerifyStatusCard } from './VerifyStatusCard';

interface Props {
  /** 내가 연결된 브랜드 (신청할 브랜드를 이름으로 찾는다) */
  brands: VerifyBrandOption[];
  defaultBrandName: string;
  defaultWebsite: string;
  defaultRole: (typeof VERIFY_ROLES)[number];
  /** 「나중에 하기」로 가는 곳 */
  laterHref: string;
  nextHref: string;
  nextLabel: string;
}

// 05 인증 배지 신청. 방법을 하나 이상 고르고 제출한다. 도메인 이메일은 코드를 확인하고 조건을 모두 통과하면 바로 승인된다.
export function VerifyForm({
  brands,
  defaultBrandName,
  defaultWebsite,
  defaultRole,
  laterHref,
  nextHref,
  nextLabel,
}: Props) {
  const t = useTranslations('verify');
  const [brandName, setBrandName] = useState(defaultBrandName);
  const [website, setWebsite] = useState(defaultWebsite);
  const [role, setRole] = useState<string>(defaultRole);
  const [methods, setMethods] = useState<VerifyMethod[]>(['domain']);
  const [domainEmail, setDomainEmail] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [codeConfirmed, setCodeConfirmed] = useState(false);
  const [licenseFile, setLicenseFile] = useState<FileMeta[]>([]);
  const [otherNote, setOtherNote] = useState('');
  const [otherFiles, setOtherFiles] = useState<FileMeta[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [outcome, setOutcome] = useState<VerifyOutcome | null>(null);
  const [isPending, startTransition] = useTransition();

  function clearError(...fields: string[]) {
    setErrors((current) => {
      const rest = { ...current };
      for (const field of fields) delete rest[field];
      return rest;
    });
  }

  function toggleMethod(method: VerifyMethod) {
    setMethods((current) =>
      current.includes(method) ? current.filter((item) => item !== method) : [...current, method],
    );
    clearError('methods');
  }

  function failed(result: { message: string; fieldErrors?: Record<string, string> }) {
    setErrors((current) => ({ ...current, ...(result.fieldErrors ?? {}) }));
    setMessage(result.message);
  }

  function sendCode() {
    startTransition(async () => {
      const result = await requestDomainCode(website, domainEmail);
      if (result.ok) {
        setCodeSent(true);
        setMessage('');
        clearError('domainEmail', 'website');
      } else failed(result);
    });
  }

  function confirmCode() {
    startTransition(async () => {
      const result = await confirmDomainCode(code);
      clearError('domainEmail');
      if (result.ok) {
        setCodeConfirmed(true);
        setMessage('');
        clearError('code', 'domainEmail');
      } else failed(result);
    });
  }

  function uploadErrorMessage(error: ImageUploadError) {
    if (error === 'INVALID_TYPE') return t('errors.fileType');
    if (error === 'TOO_LARGE') {
      return t('errors.fileTooLarge', { mb: VERIFY_LIMITS.fileBytes / 1024 / 1024 });
    }
    return t('errors.uploadAgain');
  }

  // 증빙 파일을 그 브랜드 폴더(관리자만 읽음)에 올린다. 이미 올린 파일은 다시 올리지 않는다. 미리보기 역할은 올리지 않는다.
  async function uploadAll(files: FileMeta[], orgId: string, field: string) {
    const uploaded: FileMeta[] = [];
    for (const item of files) {
      if (item.path || !item.file) {
        uploaded.push(item);
        continue;
      }
      const result = await uploadEvidence(item.file, orgId);
      if ('error' in result) {
        setErrors((current) => ({ ...current, [field]: uploadErrorMessage(result.error) }));
        return null;
      }
      uploaded.push('path' in result ? { ...item, path: result.path } : item);
    }
    return uploaded;
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      // 적은 브랜드 이름으로 내 브랜드를 찾는다 (서버가 멤버인지 다시 확인한다)
      const name = brandName.trim().toLowerCase();
      const org = brands.find((item) => item.name.trim().toLowerCase() === name) ?? null;
      let license = licenseFile;
      let others = otherFiles;
      if (org) {
        const nextLicense = methods.includes('license')
          ? await uploadAll(licenseFile, org.id, 'licenseFile')
          : licenseFile;
        const nextOthers = methods.includes('other')
          ? await uploadAll(otherFiles, org.id, 'otherFiles')
          : otherFiles;
        if (!nextLicense || !nextOthers) return;
        license = nextLicense;
        others = nextOthers;
        setLicenseFile(license);
        setOtherFiles(others);
      }
      const strip = ({ name: fileName, size, type, path }: FileMeta): FileMeta => ({
        name: fileName,
        size,
        type,
        path,
      });
      const result = await submitVerification({
        orgId: org?.id ?? null,
        brandName,
        website,
        role,
        methods,
        domainEmail,
        domainCodeConfirmed: codeConfirmed,
        licenseFile: license[0] ? strip(license[0]) : null,
        otherNote,
        otherFiles: others.map(strip),
      });
      if (result.ok) setOutcome(result.data);
      else failed(result);
    });
  }

  if (outcome)
    return <VerifyStatusCard outcome={outcome} nextHref={nextHref} nextLabel={nextLabel} />;

  const methodTitle = (method: VerifyMethod) => t(`methods.${method}.title`);
  const methodHint = (method: VerifyMethod) => t(`methods.${method}.description`);

  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-6">
      <StepIndicator
        label={t('steps.label')}
        steps={[t('steps.write'), t('steps.review'), t('steps.approved')]}
        currentIndex={0}
      />

      {message && <Notice tone="warning">{message}</Notice>}

      <Card as="section" className="flex flex-col gap-5">
        <h2 className="text-base font-semibold text-neutral-900">{t('brand.title')}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label={t('brand.name')}
            htmlFor="verify-brand-name"
            error={errors.brandName}
            isRequired
          >
            <Input
              id="verify-brand-name"
              value={brandName}
              maxLength={VERIFY_LIMITS.brandName}
              onChange={(event) => {
                setBrandName(event.target.value);
                clearError('brandName');
              }}
            />
          </Field>
          <Field
            label={t('brand.website')}
            htmlFor="verify-website"
            error={errors.website}
            isRequired
          >
            <Input
              id="verify-website"
              type="url"
              inputMode="url"
              value={website}
              placeholder="https://"
              onChange={(event) => {
                setWebsite(event.target.value);
                setCodeSent(false);
                setCodeConfirmed(false);
                clearError('website');
              }}
            />
          </Field>
        </div>
        <FieldGroup legend={t('brand.role')} isRequired>
          <div className="flex flex-wrap gap-3">
            {VERIFY_ROLES.map((value) => (
              <Radio
                key={value}
                name="verify-role"
                label={t(`brand.roles.${value}`)}
                checked={role === value}
                onChange={() => {
                  setRole(value);
                  clearError('role');
                }}
                className="rounded-control border border-neutral-200 px-3 py-2.5 has-[:checked]:border-neutral-900"
              />
            ))}
          </div>
          {errors.role && (
            <p role="alert" className="text-xs text-danger">
              {errors.role}
            </p>
          )}
        </FieldGroup>
      </Card>

      <Card as="section" className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-neutral-900">
          {t('methods.title')}{' '}
          <span className="text-sm font-normal text-neutral-500">{t('methods.hint')}</span>
        </h2>
        {errors.methods && (
          <p role="alert" className="text-sm text-danger">
            {errors.methods}
          </p>
        )}

        {VERIFY_METHODS.map((method) => (
          <MethodCard
            key={method}
            id={`verify-method-${method}`}
            title={methodTitle(method)}
            description={methodHint(method)}
            checked={methods.includes(method)}
            onToggle={() => toggleMethod(method)}
          >
            {method === 'domain' && (
              <>
                <div className="flex gap-2">
                  <Input
                    aria-label={t('methods.domain.emailLabel')}
                    type="email"
                    inputMode="email"
                    value={domainEmail}
                    placeholder="name@fitplan.app"
                    aria-invalid={errors.domainEmail ? true : undefined}
                    disabled={codeConfirmed}
                    onChange={(event) => {
                      setDomainEmail(event.target.value);
                      setCodeSent(false);
                      clearError('domainEmail');
                    }}
                  />
                  <Button
                    disabled={isPending || codeConfirmed || domainEmail.trim() === ''}
                    onClick={sendCode}
                  >
                    {codeSent ? t('methods.domain.resend') : t('methods.domain.sendCode')}
                  </Button>
                </div>
                {errors.domainEmail && (
                  <p role="alert" className="text-xs text-danger">
                    {errors.domainEmail}
                  </p>
                )}
                {codeSent && !codeConfirmed && (
                  <div className="flex flex-col gap-1.5">
                    <p className="text-xs text-neutral-500">{t('methods.domain.codeSent')}</p>
                    <div className="flex gap-2">
                      <Input
                        aria-label={t('methods.domain.codeLabel')}
                        inputMode="numeric"
                        maxLength={6}
                        value={code}
                        placeholder="000000"
                        className="tabular-nums"
                        aria-invalid={errors.code ? true : undefined}
                        onChange={(event) => {
                          setCode(event.target.value);
                          clearError('code');
                        }}
                      />
                      <Button disabled={isPending || code.trim() === ''} onClick={confirmCode}>
                        {t('methods.domain.confirm')}
                      </Button>
                    </div>
                    {errors.code && (
                      <p role="alert" className="text-xs text-danger">
                        {errors.code}
                      </p>
                    )}
                  </div>
                )}
                {codeConfirmed && (
                  <Badge tone="success" className="w-fit">
                    {t('methods.domain.confirmed')}
                  </Badge>
                )}
              </>
            )}
            {method === 'license' && (
              <FileDrop
                id="verify-license"
                label={t('files.drop')}
                files={licenseFile}
                error={errors.licenseFile}
                onChange={(files) => {
                  setLicenseFile(files);
                  clearError('licenseFile');
                }}
              />
            )}
            {method === 'invite' && (
              <Link
                href="/me/brands"
                className="w-fit text-sm text-neutral-900 underline underline-offset-4"
              >
                {t('methods.invite.link')}
              </Link>
            )}
            {method === 'other' && (
              <>
                <Field
                  label={t('methods.other.noteLabel')}
                  htmlFor="verify-other-note"
                  error={errors.otherNote}
                  hint={t('methods.other.noteCount', {
                    count: otherNote.length,
                    max: VERIFY_LIMITS.otherNote,
                  })}
                >
                  <Textarea
                    id="verify-other-note"
                    rows={3}
                    value={otherNote}
                    maxLength={VERIFY_LIMITS.otherNote}
                    placeholder={t('methods.other.notePlaceholder')}
                    onChange={(event) => {
                      setOtherNote(event.target.value);
                      clearError('otherNote');
                    }}
                  />
                </Field>
                <FileDrop
                  id="verify-other-files"
                  label={t('files.dropMany', { mb: VERIFY_LIMITS.fileBytes / 1024 / 1024 })}
                  multiple
                  files={otherFiles}
                  error={errors.otherFiles}
                  onChange={(files) => {
                    setOtherFiles(files);
                    clearError('otherFiles');
                  }}
                />
              </>
            )}
          </MethodCard>
        ))}
      </Card>

      <div className="flex flex-col-reverse gap-2 md:flex-row md:justify-end">
        <Link href={laterHref} className={buttonStyles()}>
          {t('later')}
        </Link>
        <Button type="submit" variant="primary" disabled={isPending}>
          {isPending ? t('submitting') : t('submit')}
        </Button>
      </div>

      <p className="rounded-control border border-dashed border-neutral-300 px-4 py-3 text-sm leading-relaxed text-neutral-600">
        {t('afterNote')}
      </p>
    </form>
  );
}
