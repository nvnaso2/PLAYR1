import "./_group.css";
import { useState } from "react";
import { MessageSquarePlus, Pin, PinOff, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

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

export function Current() {
  const [open, setOpen] = useState(true);
  const [activeId, setActiveId] = useState<string | null>("profile-1");

  return (
    <div className="dark min-h-screen bg-[#080808] font-sans text-white">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="left"
          className="w-[320px] max-w-[85vw] border-zinc-800 bg-zinc-950 p-0 text-white"
        >
          <SheetHeader className="border-b border-zinc-800 px-5 py-5 text-left">
            <SheetTitle className="text-white">Coach P</SheetTitle>
            <SheetDescription className="text-zinc-500">
              Your saved coaching conversations
            </SheetDescription>
          </SheetHeader>
          <div className="p-3">
            <Button className="w-full justify-start bg-orange-500 text-black hover:bg-orange-400">
              <MessageSquarePlus className="mr-2 h-4 w-4" />
              New chat
            </Button>
          </div>
          <div className="max-h-[calc(100vh-150px)] overflow-y-auto px-3 pb-4">
            <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-600">
              Recent chats
            </p>
            <div className="space-y-1">
              {conversations.map((conversation) => (
                <div
                  key={conversation.id}
                  className={`group flex items-center rounded-lg transition-colors ${
                    activeId === conversation.id
                      ? "bg-orange-500/15 text-orange-100"
                      : "hover:bg-zinc-900"
                  }`}
                >
                  <button
                    onClick={() => setActiveId(conversation.id)}
                    className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm text-zinc-300 hover:text-white"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {conversation.pinned && (
                        <Pin className="h-3 w-3 shrink-0 fill-orange-300 text-orange-300" />
                      )}
                      <span className="truncate">{conversation.title}</span>
                    </span>
                  </button>
                  <button className="rounded p-1.5 text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button className="rounded p-1.5 text-zinc-600 transition-colors hover:text-orange-300">
                    {conversation.pinned ? (
                      <PinOff className="h-3.5 w-3.5" />
                    ) : (
                      <Pin className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button className="mr-1 rounded p-1.5 text-zinc-600 opacity-0 transition-opacity group-hover:opacity-100">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
