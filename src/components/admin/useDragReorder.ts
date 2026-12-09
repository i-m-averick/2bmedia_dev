import { useRef, useState } from 'react';
import { adminFetchJson } from '../../lib/adminApi';

interface UseDragReorderOptions<T extends { id: number }> {
  items: T[];
  setItems: React.Dispatch<React.SetStateAction<T[]>>;
  endpoint: string;
  responseKey: string;
  token: string;
  onError: (msg: string | null) => void;
}

export function useDragReorder<T extends { id: number }>({
  items,
  setItems,
  endpoint,
  responseKey,
  token,
  onError,
}: UseDragReorderOptions<T>) {
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOverId, setDragOverId] = useState<number | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const dragIdRef = useRef<number | null>(null);

  const commitOrder = async (nextList: T[], previousList: T[]) => {
    setItems(nextList);
    setSavingOrder(true);
    onError(null);
    try {
      const res = await adminFetchJson<Record<string, T[]>>(endpoint, token, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: nextList.map((item) => item.id) }),
      });
      if (!res.ok) {
        setItems(previousList);
        onError(res.errorMessage || 'Не удалось сохранить новый порядок элементов.');
        return;
      }
      if (res.data && Array.isArray(res.data[responseKey])) {
        setItems(res.data[responseKey]);
      }
    } catch {
      setItems(previousList);
      onError('Ошибка сети при сохранении порядка сортировки.');
    } finally {
      setSavingOrder(false);
    }
  };

  const reorderByIds = async (sourceId: number, targetId: number) => {
    if (sourceId === targetId) return;
    const fromIdx = items.findIndex((x) => x.id === sourceId);
    const toIdx = items.findIndex((x) => x.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const previous = items;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    const normalized = next.map((item, idx) => ({ ...item, order_index: idx + 1 }));
    await commitOrder(normalized, previous);
  };

  const moveStep = async (id: number, delta: -1 | 1) => {
    const idx = items.findIndex((x) => x.id === id);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= items.length) return;
    const targetId = items[nextIdx].id;
    await reorderByIds(id, targetId);
  };

  const getDragProps = (id: number) => ({
    draggable: !savingOrder,
    onDragStart: (e: React.DragEvent) => {
      dragIdRef.current = id;
      setDraggingId(id);
      setDragOverId(null);
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(id));
    },
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragIdRef.current !== null && dragIdRef.current !== id && dragOverId !== id) {
        setDragOverId(id);
      }
    },
    onDragLeave: () => {
      if (dragOverId === id) {
        setDragOverId(null);
      }
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      const rawId = e.dataTransfer.getData('text/plain');
      const sourceId = dragIdRef.current ?? (rawId ? Number(rawId) : null);
      dragIdRef.current = null;
      setDraggingId(null);
      setDragOverId(null);
      if (sourceId && sourceId !== id) {
        void reorderByIds(sourceId, id);
      }
    },
    onDragEnd: () => {
      dragIdRef.current = null;
      setDraggingId(null);
      setDragOverId(null);
    },
  });

  return {
    draggingId,
    dragOverId,
    savingOrder,
    moveStep,
    getDragProps,
  };
}
