"use client";

import { ArrowDownUp } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Sort, SortDir, SortField } from "@/lib/task-list";

const FIELD_LABEL: Record<SortField, string> = {
  created: "Created",
  name: "Name",
  due: "Due date",
  priority: "Priority",
  points: "Points",
};

export function SortMenu({ sort }: { sort: Sort }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function set(next: Partial<Sort>) {
    const params = new URLSearchParams(searchParams);
    params.set("sort", next.field ?? sort.field);
    params.set("dir", next.dir ?? sort.dir);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <ArrowDownUp />
          Sort: {FIELD_LABEL[sort.field]} {sort.dir === "asc" ? "ascending" : "descending"}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={sort.field} onValueChange={(v) => set({ field: v as SortField })}>
          {Object.entries(FIELD_LABEL).map(([field, label]) => (
            <DropdownMenuRadioItem key={field} value={field}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={sort.dir} onValueChange={(v) => set({ dir: v as SortDir })}>
          <DropdownMenuRadioItem value="asc">Ascending</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="desc">Descending</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
