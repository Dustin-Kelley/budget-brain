'use client';

import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { BudgetGroup } from '@/lib/budget/types';
import { moveCategoryOrder } from '../actions';

function applyGroupOrder(server: BudgetGroup[], orderIds: string[] | null) {
  if (!orderIds) return server;
  if (orderIds.length !== server.length) return server;

  const byId = new Map(server.map((group) => [group.id, group]));
  const ordered: BudgetGroup[] = [];
  for (const id of orderIds) {
    const group = byId.get(id);
    if (!group) return server;
    ordered.push(group);
  }
  return ordered;
}

export function useCategoryOrder(serverGroups: BudgetGroup[]) {
  const serverIds = serverGroups.map((group) => group.id).join('|');
  const [orderState, setOrderState] = useState<{
    serverIds: string;
    orderIds: string[];
  } | null>(null);
  const orderRef = useRef<string[] | null>(null);
  const queue = useRef(Promise.resolve());

  const orderIds =
    orderState && orderState.serverIds === serverIds
      ? orderState.orderIds
      : null;
  if (orderRef.current && orderState?.serverIds !== serverIds) {
    orderRef.current = null;
  }
  const groups = applyGroupOrder(serverGroups, orderIds);

  function moveGroup(index: number, direction: -1 | 1) {
    const currentIds = orderRef.current ?? serverGroups.map((group) => group.id);
    const current = applyGroupOrder(serverGroups, currentIds);
    const target = index + direction;
    if (target < 0 || target >= current.length) return;

    const neighbor = current[target];
    const next = current.slice();
    const [moved] = next.splice(index, 1);
    if (!moved || !neighbor) return;
    next.splice(target, 0, moved);

    const before = orderRef.current;
    const nextIds = next.map((group) => group.id);
    orderRef.current = nextIds;
    setOrderState({ serverIds, orderIds: nextIds });

    queue.current = queue.current.then(async () => {
      const result = await moveCategoryOrder({
        categoryId: moved.id,
        neighborId: neighbor.id,
      });
      if (!result.error) return;
      toast.error(result.error);
      if (orderRef.current !== nextIds) return;
      orderRef.current = before;
      setOrderState(
        before ? { serverIds, orderIds: before } : null,
      );
    });
  }

  return { groups, moveGroup };
}

export function CategoryOrderButtons({
  name,
  index,
  count,
  pending,
  onMove,
}: {
  name: string;
  index: number;
  count: number;
  pending: boolean;
  onMove: (index: number, direction: -1 | 1) => void;
}) {
  const first = index === 0;
  const last = index === count - 1;

  return (
    <div
      className='flex shrink-0 items-center gap-1'
      role='group'
      aria-label={`Reorder ${name}`}
    >
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={`Move ${name} up`}
        disabled={pending || first}
        onClick={() => onMove(index, -1)}
      >
        <ChevronUp aria-hidden />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={`Move ${name} down`}
        disabled={pending || last}
        onClick={() => onMove(index, 1)}
      >
        <ChevronDown aria-hidden />
      </Button>
    </div>
  );
}
