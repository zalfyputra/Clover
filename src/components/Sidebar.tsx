"use client";

import { CalendarCheck, ChevronRight, LogOut, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "@/app/actions/auth";
import { NewProjectDialog } from "@/components/NewProjectDialog";
import { NewSprintDialog } from "@/components/NewSprintDialog";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export type SidebarSprint = { id: string; name: string; taskCount: number };
export type SidebarProject = { id: string; name: string; sprints: SidebarSprint[] };

type Props = { projects: SidebarProject[]; email: string; error: string | null };

export function Sidebar(props: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-sidebar-border bg-sidebar md:flex">
        <SidebarNav {...props} />
      </aside>
      <header className="flex items-center gap-2 border-b px-2 py-2 md:hidden">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SidebarNav {...props} onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="font-semibold">Clover</span>
      </header>
    </>
  );
}

function SidebarNav({ projects, email, error, onNavigate }: Props & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const linkClass = (active: boolean) =>
    cn(
      "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring",
      active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
    );

  return (
    <nav aria-label="Sidebar" className="flex min-h-0 w-full flex-col text-sidebar-foreground">
      <div className="px-4 py-3 text-lg font-semibold">Clover</div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2">
        <Link href="/" onNavigate={onNavigate} aria-current={pathname === "/" ? "page" : undefined} className={linkClass(pathname === "/")}>
          <CalendarCheck className="size-4" aria-hidden />
          Current
        </Link>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">Projects</h2>
            <NewProjectDialog />
          </div>
          {error && (
            <p role="alert" className="px-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <ul className="flex flex-col gap-1">
            {projects.map((p) => (
              <li key={p.id}>
                <Collapsible defaultOpen>
                  <div className="flex items-center gap-1">
                    <CollapsibleTrigger asChild>
                      <Button variant="ghost" size="icon-xs" aria-label={`Toggle ${p.name}`} className="group">
                        <ChevronRight className="transition-transform group-data-[state=open]:rotate-90" />
                      </Button>
                    </CollapsibleTrigger>
                    <Link
                      href={`/projects/${p.id}`}
                      onNavigate={onNavigate}
                      aria-current={pathname === `/projects/${p.id}` ? "page" : undefined}
                      className={cn(linkClass(pathname === `/projects/${p.id}`), "min-w-0 flex-1 truncate")}
                    >
                      {p.name}
                    </Link>
                  </div>
                  <CollapsibleContent className="flex flex-col gap-0.5 pl-6">
                    <ul className="flex flex-col gap-0.5">
                      {p.sprints.map((s) => {
                        const href = `/projects/${p.id}/sprints/${s.id}`;
                        const active = pathname === href;
                        return (
                          <li key={s.id}>
                            <Link
                              href={href}
                              onNavigate={onNavigate}
                              aria-current={active ? "page" : undefined}
                              className={linkClass(active)}
                            >
                              <span className="min-w-0 flex-1 truncate">{s.name}</span>
                              <span className="text-xs text-muted-foreground tabular-nums">{s.taskCount}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                    <div>
                      <NewSprintDialog projectId={p.id} projectName={p.name} />
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-sidebar-border px-4 py-3">
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground" title={email}>
          {email}
        </span>
        <form action={signOut}>
          <Button type="submit" variant="ghost" size="sm">
            <LogOut />
            Sign out
          </Button>
        </form>
      </div>
    </nav>
  );
}
