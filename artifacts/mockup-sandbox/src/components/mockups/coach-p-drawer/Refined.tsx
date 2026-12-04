import "./_group.css";
import { useState } from "react";
import { MessageSquarePlus, Pin, PinOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const conversations = [
  { id: "profile-1", title: "My player profile insights", pinned: false },
  { id: "profile-2", title: "My player profile insights", pinned: false },
  { id: "player-build", title: "Build my PLAYR1 Player Blueprint", pinned: true },
  { id: "next-game", title: "Prepare for my next game", pinned: false },
  { id: "first-workout-1", title: "My first Coach P workout", pinned: false },
  { id: "first-workout-2", title: "My first Coach P workout", pinned: false },
  { id: "first-workout-3", title: "My first Coach P workout", pinned: false },
  { id: "setup", title: "I just finished setting up my profile", pinned: false },
  { id: "first-builder", title: "Build my first workout", pinned: false },
  { id: "first-game", title: "Your first Coach P workout", pinned: false },
  { id: "last-session", title: "Review my last training session", pinned: false },
  { id: "next-workout", title: "Build my next workout", pinned: false },
  { id: "opportunity", title: "Find my biggest opportunity", pinned: false },
];

export function Refined() {
  const [open, setOpen] = useState(true);
  const [activeId, setActiveId] = useState<string | null>("profile-1");
  const [pinnedIds, setPinnedIds] = useState(
    () => new Set(conversations.filter((conversation) => conversation.pinned).map((conversation) => conversation.id)),
  );

  const togglePin = (id: string) => {
    setPinnedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="dark min-h-screen bg-[#080808] font-sans text-white">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          aria-describedby={undefined}
          className="flex w-[320px] max-w-[85vw] flex-col gap-0 rounded-r-[28px] border-white/[0.07] bg-[#0b0b0c] p-4 text-white shadow-[20px_0_70px_rgba(0,0,0,0.55)] [&>button]:rounded-full [&>button]:bg-white/[0.04] [&>button]:text-zinc-400 [&>button]:opacity-100 [&>button:hover]:bg-white/[0.09] [&>button:hover]:text-white [&>button:focus]:ring-0 [&>button:focus]:ring-offset-0 [&>button:focus-visible]:ring-1 [&>button:focus-visible]:ring-white/30 [&>button:focus-visible]:ring-offset-0"
        >
          <SheetTitle className="sr-only">Saved Coach P conversations</SheetTitle>

          <div className="mb-7 flex shrink-0 items-center">
              <Button className="h-11 w-fit justify-start gap-3 rounded-full border border-orange-200/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-700 px-3.5 text-white shadow-[inset_0_1px_2px_rgba(255,255,255,0.7),0_5px_18px_rgba(249,115,22,0.35)] transition-all hover:brightness-105 focus-visible:ring-2 focus-visible:ring-orange-200/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0b0c]">
                <MessageSquarePlus className="h-4 w-4 text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]" strokeWidth={2.4} />
              <span className="pr-1">New chat</span>
            </Button>
          </div>

          <div className="mb-3 shrink-0 px-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-zinc-500">
              Recent chats
            </p>
          </div>

          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pb-3">
            {conversations.map((conversation) => {
              const isPinned = pinnedIds.has(conversation.id);
              const isActive = activeId === conversation.id;
              return (
                <div
                  key={conversation.id}
                  className={`group relative flex items-center rounded-2xl transition-colors ${
                    isActive
                      ? "bg-[#d5c3a3]/[0.08] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.045)]"
                      : "hover:bg-white/[0.035]"
                  }`}
                >
                  <button
                    onClick={() => setActiveId(conversation.id)}
                    className="min-w-0 flex-1 truncate rounded-2xl px-3 py-3 pr-12 text-left text-sm leading-snug text-zinc-300 transition-[padding,color] group-hover:pr-24 group-focus-within:pr-24 hover:text-white"
                    title={conversation.title}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {isActive ? (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4c2a4]" />
                      ) : isPinned ? (
                        <Pin className="h-3 w-3 shrink-0 fill-[#b9a88d] text-[#b9a88d]" />
                      ) : null}
                      <span className="truncate">{conversation.title}</span>
                    </span>
                  </button>
                  <button
                    onClick={() => undefined}
                    className="absolute right-[4.5rem] rounded-full p-2 text-zinc-600 opacity-0 transition-colors hover:bg-white/[0.07] hover:text-zinc-200 group-hover:opacity-100 group-focus-within:opacity-100"
                    aria-label={`Rename ${conversation.title}`}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => togglePin(conversation.id)}
                    className={`absolute right-2 rounded-full p-2 transition-colors hover:bg-white/[0.07] ${
                      isPinned ? "text-[#c2b096]" : "text-zinc-700 hover:text-zinc-300"
                    }`}
                    aria-label={isPinned ? `Unpin ${conversation.title}` : `Pin ${conversation.title}`}
                  >
                    {isPinned ? (
                      <PinOff className="h-3.5 w-3.5" />
                    ) : (
                      <Pin className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    onClick={() => undefined}
                    className="absolute right-10 rounded-full p-2 text-zinc-600 opacity-0 transition-colors hover:bg-white/[0.07] hover:text-red-300 group-hover:opacity-100 group-focus-within:opacity-100"
                    aria-label={`Delete ${conversation.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
