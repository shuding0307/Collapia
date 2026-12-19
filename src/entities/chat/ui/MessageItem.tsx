import { FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Link } from '@/shared/i18n';
import { cn } from '@/shared/lib';

import { formatClock } from '../lib/formatChatTime';
import type { ApplicationStatus, ChatMessage, UserMessage } from '../model/types';

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)}MB`
    : `${Math.max(1, Math.round(bytes / 1024))}KB`;
}

interface Props {
  message: ChatMessage;
  /** 내가 보낸 메시지인지 */
  isMine: boolean;
  /** 번역 보기 버튼과 번역문 (상대 메시지 아래) */
  footer?: React.ReactNode;
}

function StatusText({ status }: { status: ApplicationStatus }) {
  const t = useTranslations('application.status');
  return <>{t(status)}</>;
}

// 대화 안의 메시지 한 줄. 사람이 쓴 건 말풍선(내 건 오른쪽·진하게), 시스템 메시지는 가운데 알약이다.
// 메시지는 텍스트로만 보여주고 (HTML·마크다운 없음), 시스템 메시지의 공고 이름을 누르면 그 공고로 간다.
export function MessageItem({ message, isMine, footer }: Props) {
  const t = useTranslations('chat.message');

  if (message.kind === 'system') {
    return (
      <li className="flex justify-center">
        <p className="max-w-full rounded-full bg-neutral-100 px-4 py-1.5 text-center text-xs text-neutral-600">
          {message.event === 'status_changed' && message.from && message.to ? (
            <>
              {t('statusChanged')} · <StatusText status={message.from} /> →{' '}
              <StatusText status={message.to} />
            </>
          ) : (
            t(`events.${message.event}`, { name: message.actorName ?? '' })
          )}
          {' · '}
          <Link
            href={`/jobs/${message.jobId}`}
            className="text-neutral-900 underline underline-offset-2"
          >
            {message.jobTitle}
          </Link>
        </p>
      </li>
    );
  }

  const user: UserMessage = message;
  return (
    <li className={cn('flex flex-col gap-1', isMine ? 'items-end' : 'items-start')}>
      {!isMine && user.side === 'brand' && (
        <span className="px-1 text-xs text-neutral-500">{user.senderName}</span>
      )}
      <div
        className={cn(
          'flex max-w-[85%] flex-col gap-2 rounded-card px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
          isMine
            ? 'bg-neutral-900 text-neutral-0'
            : 'border border-neutral-200 bg-neutral-0 text-neutral-900',
        )}
      >
        {user.body && <span lang={user.lang}>{user.body}</span>}
        {user.attachments.map((file, index) => {
          const key = file.path ?? `${file.name}-${index}`;
          // 실제 방의 이미지는 썸네일, 누르면 새 탭에서 원본 (10분짜리 서명 URL 이라 이미지 최적화를 거치지 않는다)
          if (file.url && file.type.startsWith('image/')) {
            return (
              <a key={key} href={file.url} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={file.url}
                  alt={file.name}
                  className="max-h-60 max-w-full rounded-control object-contain"
                />
              </a>
            );
          }
          const content = (
            <>
              <FileText aria-hidden size={16} strokeWidth={1.5} />
              <span className="break-all">{file.name}</span>
              {file.size > 0 && (
                <span className="shrink-0 opacity-70">{formatSize(file.size)}</span>
              )}
            </>
          );
          const className = cn(
            'inline-flex items-center gap-2 rounded-control border px-3 py-2 text-xs',
            isMine ? 'border-neutral-600' : 'border-neutral-200 bg-neutral-50',
          );
          // PDF 는 열람(새 탭)과 별개로 내려받을 수 있다. 서명 URL 에 download 를 붙이면 Storage 가 첨부 파일로 내려준다.
          return file.url ? (
            <span key={key} className="flex flex-wrap items-center gap-2">
              <a
                href={file.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(className, 'underline-offset-2 hover:underline')}
              >
                {content}
              </a>
              <a
                href={`${file.url}${file.url.includes('?') ? '&' : '?'}download=${encodeURIComponent(file.name)}`}
                className="text-xs underline underline-offset-2 opacity-80 hover:opacity-100"
              >
                {t('download')}
              </a>
            </span>
          ) : (
            <span key={key} className={className}>
              {content}
            </span>
          );
        })}
      </div>
      <div className="flex items-center gap-2 px-1 text-xs text-neutral-500">
        <span className="tabular-nums">{formatClock(user.at)}</span>
        {footer}
      </div>
    </li>
  );
}
