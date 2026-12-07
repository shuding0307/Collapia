import { getTranslations } from 'next-intl/server';

import { todoArea, type AdminTodo } from '@/entities/admin';
import { Link } from '@/shared/i18n';
import { Badge, Card, EmptyState, SectionHeading } from '@/shared/ui';

type Translator = Awaited<ReturnType<typeof getTranslations<'adminDashboard'>>>;
type ReasonTranslator = Awaited<ReturnType<typeof getTranslations<'adminReports.reasons'>>>;

function todoText(t: Translator, tReason: ReasonTranslator, todo: AdminTodo) {
  switch (todo.kind) {
    case 'verification':
      return t('todo.verification', { name: todo.name, brand: todo.brand });
    case 'autoApproval':
      return t('todo.autoApproval', { brand: todo.brand });
    case 'report':
      return t('todo.report', { reason: tReason(todo.reason), target: todo.target });
    case 'hideRequest':
      return t('todo.hideRequest', { target: todo.target });
    case 'unpaid':
      return t('todo.unpaid', { brand: todo.brand, creator: todo.creator });
    case 'feedback':
      return t('todo.feedback', { count: todo.count });
    case 'job':
      return t('todo.job', { title: todo.title });
    case 'member':
      return t('todo.member', { count: todo.count });
  }
}

// 오늘 처리할 일: 운영자 1~2명 기준이라 대시보드에서 가장 위에 둔다.
export async function TodoCard({ todos }: { todos: AdminTodo[] }) {
  const [t, tReason] = await Promise.all([
    getTranslations('adminDashboard'),
    getTranslations('adminReports.reasons'),
  ]);
  return (
    <Card as="section" aria-labelledby="admin-todo" className="flex flex-col gap-2">
      <SectionHeading
        title={<span id="admin-todo">{t('todoTitle')}</span>}
        description={t('todoCount', { count: todos.length })}
      />
      {todos.length === 0 ? (
        <EmptyState title={t('todoEmpty')} />
      ) : (
        <ul>
          {todos.map((todo) => (
            <li key={todo.id} className="border-b border-neutral-200 last:border-b-0">
              <Link
                href={todo.href}
                className="flex items-center justify-between gap-4 py-3.5 text-sm text-neutral-900 transition-colors hover:text-accent"
              >
                <span className="min-w-0">{todoText(t, tReason, todo)}</span>
                <Badge>{t(`area.${todoArea(todo)}`)}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
