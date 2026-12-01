'use client';

import { useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { BudgetGroup } from '@/lib/budget/types';
import { moveCategoryOrder } from '../actions';

function applyGroupOrder(server: BudgetGroup[], orderIds: string[] | null) {
  if (!orderIds || orderIds.length === 0) return server;
  const byId = new Map(server.map((group) => [group.id, group]));
  const ordered: BudgetGroup[] = [];
  const used = new Set<string>();
  for (const id of orderIds) {
    const group = byId.get(id);
    if (!group || used.has(group.id)) continue;
    ordered.push(group);
    used.add(group.id);
  }
  for (const group of server) {
    if (!used.has(group.id)) ordered.push(group);
  }
  return ordered;
}

function remapOrder(orderIds: string[] | null, server: BudgetGroup[]) {
  if (!orderIds) return null;
  const serverIds = server.map((group) => group.id);
  const serverSet = new Set(serverIds);
  const missing = orderIds.filter((id) => !serverSet.has(id));
  const extra = serverIds.filter((id) => !orderIds.includes(id));
  if (missing.length === 1 && extra.length === 1) {
    return orderIds.map((id) => (id === missing[0] ? extra[0] : id));
  }
  const kept = orderIds.filter((id) => serverSet.has(id));
  return [...kept, ...extra];
}

export function useCategoryOrder(serverGroups: BudgetGroup[]) {
  const [orderIds, setOrderIds] = useState<string[] | null>(null);
  const orderRef = useRef<string[] | null>(null);
  const confirmedRef = useRef<string[] | null>(null);
  const generation = useRef(0);
  const queue = useRef(Promise.resolve());

  const remapped = remapOrder(orderRef.current, serverGroups);
  if (
    remapped &&
    orderRef.current &&
    remapped.join('|') !== orderRef.current.join('|')
  ) {
    orderRef.current = remapped;
    if (orderIds) setOrderIds(remapped);
  }
  const groups = applyGroupOrder(serverGroups, orderRef.current ?? orderIds);

  function moveGroup(index: number, direction: -1 | 1) {
    const currentIds =
      orderRef.current ?? serverGroups.map((group) => group.id);
    const current = applyGroupOrder(serverGroups, currentIds);
    const target = index + direction;
    if (target < 0 || target >= current.length) return;

    const neighbor = current[target];
    const next = current.slice();
    const [moved] = next.splice(index, 1);
    if (!moved || !neighbor) return;
    next.splice(target, 0, moved);

    const nextIds = next.map((group) => group.id);
    const gen = generation.current;
    orderRef.current = nextIds;
    setOrderIds(nextIds);

    queue.current = queue.current.then(async () => {
      if (generation.current !== gen) return;
      const result = await moveCategoryOrder({
        categoryId: moved.id,
        neighborId: neighbor.id,
      });
      if (generation.current !== gen) return;
      if (!result.error) {
        confirmedRef.current = nextIds;
        return;
      }
      generation.current += 1;
      const fallback = remapOrder(confirmedRef.current, serverGroups);
      orderRef.current = fallback;
      setOrderIds(fallback);
      toast.error(result.error);
    });
  }

  return { groups, moveGroup };
}

export function CategoryOrderButtons({
  name,
  index,
  count,
  onMove,
}: {
  name: string;
  index: number;
  count: number;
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
        disabled={first}
        onClick={() => onMove(index, -1)}
      >
        <ChevronUp aria-hidden />
      </Button>
      <Button
        type='button'
        variant='ghost'
        size='icon'
        aria-label={`Move ${name} down`}
        disabled={last}
        onClick={() => onMove(index, 1)}
      >
        <ChevronDown aria-hidden />
      </Button>
    </div>
  );
}
