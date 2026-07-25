"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpenCheck,
  Download,
  Info,
  MenuSquare,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { Conversation } from "@/lib/types";
import { formatDate } from "@/lib/utils";

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onExport: (conversation: Conversation) => void;
  mobile?: boolean;
}

export function Sidebar({
  conversations,
  activeId,
  collapsed,
  onCollapsedChange,
  onSelect,
  onNew,
  onRename,
  onDelete,
  onClearAll,
  onExport,
  mobile = false,
}: SidebarProps) {
  const [query, setQuery] = React.useState("");
  const [renameTarget, setRenameTarget] = React.useState<Conversation | null>(
    null,
  );
  const [renameValue, setRenameValue] = React.useState("");
  const [clearOpen, setClearOpen] = React.useState(false);

  const filtered = React.useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return normalized
      ? conversations.filter((conversation) =>
          conversation.title.toLowerCase().includes(normalized),
        )
      : conversations;
  }, [conversations, query]);

  const isCollapsed = collapsed && !mobile;

  return (
    <aside
      className="flex h-full flex-col bg-card/75 backdrop-blur-xl"
      aria-label="Conversation sidebar"
    >
      <div className="flex h-16 items-center gap-3 border-b px-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <BookOpenCheck className="h-5 w-5" />
        </div>
        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold tracking-tight">
              StudyHorse AI
            </p>
            <p className="truncate text-xs text-muted-foreground">
              AI Homework Helper
            </p>
          </div>
        )}
        {!mobile && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onCollapsedChange(!collapsed)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-4 w-4" />
                ) : (
                  <PanelLeftClose className="h-4 w-4" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              {collapsed ? "Expand" : "Collapse"}
            </TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="space-y-2 p-3">
        <Button
          className="w-full justify-start gap-2"
          size={isCollapsed ? "icon" : "default"}
          onClick={onNew}
        >
          <Plus className="h-4 w-4" />
          {!isCollapsed && "New conversation"}
        </Button>
        {!isCollapsed && (
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search conversations"
              className="pl-9"
              aria-label="Search conversations"
            />
          </div>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1 px-2">
        <nav className="space-y-1 pb-4" aria-label="Conversation history">
          {filtered.length === 0 && !isCollapsed ? (
            <div className="mx-2 rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
              {query
                ? "No conversations match your search."
                : "Your conversations will appear here."}
            </div>
          ) : null}

          {filtered.map((conversation) => (
            <div key={conversation.id} className="group relative">
              <button
                type="button"
                onClick={() => onSelect(conversation.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${activeId === conversation.id ? "bg-primary/10 text-primary" : "hover:bg-accent"}`}
                aria-current={activeId === conversation.id ? "page" : undefined}
                title={isCollapsed ? conversation.title : undefined}
              >
                <MenuSquare className="h-4 w-4 shrink-0" />
                {!isCollapsed && (
                  <div className="min-w-0 flex-1 pr-6">
                    <p className="truncate text-sm font-medium">
                      {conversation.title}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {conversation.subject} ·{" "}
                      {formatDate(conversation.updatedAt)}
                    </p>
                  </div>
                )}
              </button>

              {!isCollapsed && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1.5 h-8 w-8 opacity-0 group-hover:opacity-100 focus:opacity-100"
                      aria-label={`Open actions for ${conversation.title}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setRenameTarget(conversation);
                        setRenameValue(conversation.title);
                      }}
                    >
                      <Pencil className="mr-2 h-4 w-4" />
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => onExport(conversation)}>
                      <Download className="mr-2 h-4 w-4" />
                      Export Markdown
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => onDelete(conversation.id)}
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          ))}
        </nav>
      </ScrollArea>

      <div className="space-y-1 border-t p-2">
        <Button
          asChild
          variant="ghost"
          size={isCollapsed ? "icon" : "default"}
          className="w-full justify-start gap-3"
        >
          <Link href="/settings">
            <Settings className="h-4 w-4" />
            {!isCollapsed && "Settings"}
          </Link>
        </Button>
        <Button
          asChild
          variant="ghost"
          size={isCollapsed ? "icon" : "default"}
          className="w-full justify-start gap-3"
        >
          <Link href="/about">
            <Info className="h-4 w-4" />
            {!isCollapsed && "About & privacy"}
          </Link>
        </Button>
        {conversations.length > 0 && !isCollapsed && (
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-destructive hover:text-destructive"
            onClick={() => setClearOpen(true)}
          >
            <Trash2 className="h-4 w-4" />
            Clear all history
          </Button>
        )}
      </div>

      <Dialog
        open={Boolean(renameTarget)}
        onOpenChange={(open) => !open && setRenameTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename conversation</DialogTitle>
            <DialogDescription>
              Use a short title that will be easy to find later.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={renameValue}
            onChange={(event) => setRenameValue(event.target.value)}
            maxLength={80}
            autoFocus
            onKeyDown={(event) => {
              if (event.key === "Enter" && renameTarget) {
                onRename(renameTarget.id, renameValue);
                setRenameTarget(null);
              }
            }}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (renameTarget) onRename(renameTarget.id, renameValue);
                setRenameTarget(null);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Clear all history?</DialogTitle>
            <DialogDescription>
              This permanently removes every locally stored StudyHorse
              conversation from this browser.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClearOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                onClearAll();
                setClearOpen(false);
              }}
            >
              Clear all
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  );
}
