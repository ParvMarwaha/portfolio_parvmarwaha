"use client";

/** Drag to reorder (mouse, touch or keyboard), with up/down buttons as well. */
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, GripVertical, Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { newId } from "@/lib/admin/fields";
import { useConfirm } from "./kit";
import { iconButtonClass } from "./ui";

type Props<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  itemName: string;
  title: (item: T, index: number) => string;
  subtitle?: (item: T) => string;
  icon?: (item: T) => React.ReactNode;
  thumbnail?: (item: T) => string | undefined;
  render: (item: T, index: number) => React.ReactNode;
  /** Keeps the item open, e.g. when it has an error. */
  forceOpen?: (index: number) => boolean;
  addControl: (add: (item: T) => void) => React.ReactNode;
};

export function SortableList<T>({ items, onChange, itemName, title, subtitle, icon, thumbnail, render, forceOpen, addControl }: Props<T>) {
  // Stable keys for items that have no id of their own, so inputs keep focus.
  const [keys, setKeys] = useState<string[]>(() => items.map(newId));
  if (keys.length !== items.length) setKeys(items.map((_, i) => keys[i] ?? newId()));
  const [open, setOpen] = useState<Set<string>>(new Set());
  const confirm = useConfirm();
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    setKeys(arrayMove(keys, from, to));
    onChange(arrayMove(items, from, to));
  };
  const remove = async (index: number) => {
    if (!(await confirm({ title: `Remove this ${itemName}?`, body: "You can still undo it before publishing.", action: "Remove" }))) return;
    setKeys(keys.filter((_, i) => i !== index));
    onChange(items.filter((_, i) => i !== index));
  };
  const add = (item: T) => {
    const key = newId();
    setKeys([...keys, key]);
    setOpen(new Set(open).add(key));
    onChange([...items, item]);
  };
  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) move(keys.indexOf(String(active.id)), keys.indexOf(String(over.id)));
  };

  return (
    <div className="space-y-2">
      <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={keys} strategy={verticalListSortingStrategy}>
          {items.map((item, index) => {
            const key = keys[index];
            if (!key) return null;
            // Stay open once opened for a problem, so it does not fold away while being fixed.
            if (forceOpen?.(index) && !open.has(key)) setOpen(new Set(open).add(key));
            const expanded = open.has(key) || !!forceOpen?.(index);
            return (
              <Row
                key={key}
                id={key}
                title={title(item, index)}
                subtitle={subtitle?.(item)}
                icon={icon?.(item)}
                image={thumbnail?.(item)}
                expanded={expanded}
                invalid={!!forceOpen?.(index)}
                onToggle={() => {
                  const next = new Set(open);
                  if (!next.delete(key)) next.add(key);
                  setOpen(next);
                }}
                actions={
                  <>
                    <button type="button" className={`${iconButtonClass} !size-8`} disabled={index === 0} onClick={() => move(index, index - 1)} aria-label="Move up"><ArrowUp className="size-4" /></button>
                    <button type="button" className={`${iconButtonClass} !size-8`} disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label="Move down"><ArrowDown className="size-4" /></button>
                    <button type="button" className="inline-flex size-8 items-center justify-center rounded-full text-red-700 hover:bg-red-50" onClick={() => void remove(index)} aria-label="Remove"><Trash2 className="size-4" /></button>
                  </>
                }
              >
                {expanded && render(item, index)}
              </Row>
            );
          })}
        </SortableContext>
      </DndContext>
      {addControl(add)}
    </div>
  );
}

type RowProps = {
  id: string;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  image?: string;
  expanded: boolean;
  invalid: boolean;
  onToggle: () => void;
  actions: React.ReactNode;
  children: React.ReactNode;
};

function Row({ id, title, subtitle, icon, image, expanded, invalid, onToggle, actions, children }: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`rounded-2xl border bg-white ${invalid ? "border-red-500" : expanded ? "border-black/25" : "border-black/10"} ${isDragging ? "relative z-10 shadow-xl" : ""}`}
    >
      <div className="flex items-center gap-2 p-2">
        <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners} className="cursor-grab touch-none p-1 text-black/30 hover:text-black" aria-label={`Drag to reorder ${title}`}>
          <GripVertical className="size-4" />
        </button>
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          {icon && <span className="hidden size-9 sm:flex shrink-0 items-center justify-center rounded-full bg-canvas">{icon}</span>}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="hidden h-10 w-12 shrink-0 sm:block rounded-lg object-cover" />}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm font-medium sm:line-clamp-1">{title}</span>
            {subtitle && <span className="block truncate text-xs text-black/45">{subtitle}</span>}
          </span>
          {expanded ? <ChevronDown className="hidden size-4 shrink-0 sm:block" /> : <ChevronRight className="hidden size-4 shrink-0 text-black/40 sm:block" />}
        </button>
        <span className="flex shrink-0 gap-1">{actions}</span>
      </div>
      {expanded && <div className="space-y-4 border-t border-black/10 p-3 sm:p-4">{children}</div>}
    </div>
  );
}
