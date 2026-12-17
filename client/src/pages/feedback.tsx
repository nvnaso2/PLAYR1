import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useAdmin } from "@/hooks/use-admin";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ChevronUp, Plus, Trash2, MessageSquare, Lightbulb, Bug, Megaphone,
  CheckCircle2, Clock, Circle, BookOpen, XCircle, Send, ChevronRight, X
} from "lucide-react";
import type { FeedbackPost, FeedbackCategory, FeedbackComment } from "@shared/schema";
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES } from "@shared/schema";

type FeedbackPostWithMeta = FeedbackPost & { authorName: string; hasVoted: boolean };

const CATEGORY_LABELS: Record<string, string> = {
  "bug": "Bug Report",
  "feature-request": "Feature Request",
  "suggestion": "Suggestion",
  "general": "General",
};

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "bug": Bug,
  "feature-request": Lightbulb,
  "suggestion": MessageSquare,
  "general": Megaphone,
};

const CATEGORY_COLORS: Record<string, string> = {
  "bug": "bg-rose-500/[0.08] text-rose-200 border-rose-300/15",
  "feature-request": "bg-orange-500/[0.09] text-orange-200 border-orange-300/20",
  "suggestion": "bg-white/[0.05] text-zinc-300 border-white/[0.1]",
  "general": "bg-white/[0.035] text-zinc-400 border-white/[0.08]",
};

const STATUS_CONFIG: Record<string, {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeClass: string;
  btnClass: string;
  ringClass: string;
}> = {
  "open": {
    label: "Open",
    icon: Circle,
    badgeClass: "bg-white/[0.08] text-zinc-200 border-white/15",
    btnClass: "border-white/20 bg-white/[0.1] text-white hover:bg-white/[0.15]",
    ringClass: "ring-white/30",
  },
  "in-review": {
    label: "In Review",
    icon: Clock,
    badgeClass: "bg-amber-400/[0.08] text-amber-200 border-amber-200/20",
    btnClass: "border-amber-300/25 bg-amber-400/[0.08] text-amber-200 hover:bg-amber-400/[0.15]",
    ringClass: "ring-amber-300/50",
  },
  "planned": {
    label: "Planned",
    icon: BookOpen,
    badgeClass: "bg-sky-400/[0.08] text-sky-200 border-sky-200/20",
    btnClass: "border-sky-300/25 bg-sky-400/[0.08] text-sky-200 hover:bg-sky-400/[0.15]",
    ringClass: "ring-sky-300/50",
  },
  "done": {
    label: "Done",
    icon: CheckCircle2,
    badgeClass: "bg-emerald-400/[0.08] text-emerald-200 border-emerald-200/20",
    btnClass: "border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-200 hover:bg-emerald-400/[0.15]",
    ringClass: "ring-emerald-300/50",
  },
  "closed": {
    label: "Closed",
    icon: XCircle,
    badgeClass: "bg-rose-400/[0.08] text-rose-200 border-rose-200/20",
    btnClass: "border-rose-300/25 bg-rose-400/[0.08] text-rose-200 hover:bg-rose-400/[0.15]",
    ringClass: "ring-rose-300/50",
  },
};

// ─── Status Badge for regular users ──────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG["open"];
  const Icon = cfg.icon;
  return (
    <div className="flex min-w-0 items-center">
      <span className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[10px] font-semibold uppercase tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,.06)] sm:text-[11px] ${cfg.badgeClass}`}>
        <Icon className="h-3.5 w-3.5" />
        {cfg.label}
      </span>
    </div>
  );
}

// ─── Admin Status Picker ──────────────────────────────────────────────────────
function AdminStatusPicker({ postId, current, onUpdate }: { postId: string; current: string; onUpdate: (val: string) => void }) {
  const cfg = STATUS_CONFIG[current] ?? STATUS_CONFIG.open;
  return (
    <div className="shrink-0" onClick={event => event.stopPropagation()}>
      <Select
        value={current}
        onValueChange={value => onUpdate(value)}
      >
        <SelectTrigger
          aria-label="Update feedback status"
          className={`h-9 w-[138px] gap-2 rounded-full border px-3 text-[10px] font-semibold uppercase tracking-wide focus:ring-2 focus:ring-white/50 sm:text-[11px] ${cfg.badgeClass}`}
          data-testid={`select-status-${postId}`}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-2xl border-white/15 bg-zinc-950 text-white">
          {FEEDBACK_STATUSES.map(status => {
            const statusCfg = STATUS_CONFIG[status];
            const StatusIcon = statusCfg.icon;
            return (
              <SelectItem key={status} value={status} className="focus:bg-white/[0.08] focus:text-white">
                <span className="flex items-center gap-2">
                  <StatusIcon className="h-3.5 w-3.5" />
                  {statusCfg.label}
                </span>
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── Comment Thread ───────────────────────────────────────────────────────────
function CommentThread({ postId }: { postId: string }) {
  const { user } = useAuth();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();
  const [newComment, setNewComment] = useState("");

  const { data: comments = [], isLoading } = useQuery<FeedbackComment[]>({
    queryKey: ["/api/feedback", postId, "comments"],
    queryFn: async () => {
      const res = await apiRequest("GET", `/api/feedback/${postId}/comments`);
      return res.json();
    },
  });

  const addMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", `/api/feedback/${postId}/comments`, { content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback", postId, "comments"] });
      setNewComment("");
    },
    onError: () => toast({ title: "Failed to post comment", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (commentId: string) => {
      const res = await apiRequest("DELETE", `/api/feedback/${postId}/comments/${commentId}`);
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/feedback", postId, "comments"] }),
    onError: () => toast({ title: "Failed to delete comment", variant: "destructive" }),
  });

  return (
    <div className="mt-4 space-y-3 border-t border-white/[0.08] pt-4">
      {isLoading ? (
        <div className="space-y-2">
          {[1, 2].map(i => <Skeleton key={i} className="h-12 w-3/4 rounded-2xl bg-zinc-800" />)}
        </div>
      ) : comments.length > 0 ? (
        <div className="space-y-3 py-1">
          {comments.map(c => {
            const isMe = c.userId === user?.id;
            const canDelete = isAdmin || isMe;
            return (
              <div
                key={c.id}
                className={`group flex ${isMe ? "justify-end" : "justify-start"}`}
                data-testid={`comment-${c.id}`}
              >
                <div className={`flex max-w-[80%] items-end gap-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                  <Avatar className="mb-4 h-7 w-7 shrink-0">
                    <AvatarFallback className={`text-[10px] font-semibold ${isMe ? "bg-orange-400/20 text-orange-200" : "bg-white/[0.08] text-zinc-300"}`}>
                      {(c.authorName || "U").charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`min-w-0 ${isMe ? "text-right" : "text-left"}`}>
                    <div className={`mb-1 flex items-center gap-2 px-1 ${isMe ? "justify-end" : "justify-start"}`}>
                      <span className="max-w-[160px] truncate text-[11px] font-semibold text-zinc-300">{c.authorName}</span>
                      {canDelete && (
                        <button
                          onClick={() => deleteMutation.mutate(c.id)}
                          aria-label={`Delete comment by ${c.authorName}`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-zinc-500 transition-colors hover:bg-white/[0.08] hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:opacity-0 sm:group-hover:opacity-100"
                          data-testid={`button-delete-comment-${c.id}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <div className={`inline-block max-w-full rounded-md px-3 py-2 text-left ${isMe ? "bg-orange-500/[0.16] text-orange-50" : "bg-white/[0.07] text-zinc-200"}`}>
                      <p className="whitespace-pre-wrap break-words text-sm leading-5">{c.content}</p>
                      <p className={`mt-1 text-[10px] ${isMe ? "text-orange-100/55" : "text-zinc-500"}`}>
                        {new Date(c.createdAt!).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="py-2 text-center text-xs text-zinc-500">No comments yet</p>
      )}

      {/* Add comment */}
      <div className="flex gap-2 items-end">
        <Textarea
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          rows={2}
          className="min-h-11 resize-none rounded-2xl border-white/[0.1] bg-white/[0.04] text-sm text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-orange-400"
          onKeyDown={e => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && newComment.trim()) {
              addMutation.mutate(newComment);
            }
          }}
          data-testid={`input-comment-${postId}`}
        />
        <Button
          size="sm"
          onClick={() => newComment.trim() && addMutation.mutate(newComment)}
          disabled={addMutation.isPending || !newComment.trim()}
          className="h-11 w-11 shrink-0 rounded-full border border-orange-300/25 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-700 text-black hover:brightness-110"
          data-testid={`button-submit-comment-${postId}`}
        >
          <Send className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function FeedbackPage() {
  const [, setLocation] = useLocation();
  const { isAdmin } = useAdmin();
  const { toast } = useToast();

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("top");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newContent, setNewContent] = useState("");
  const [newCategory, setNewCategory] = useState<FeedbackCategory>("general");
  const [selectedPost, setSelectedPost] = useState<FeedbackPostWithMeta | null>(null);

  const { data: posts = [], isLoading } = useQuery<FeedbackPostWithMeta[]>({
    queryKey: ["/api/feedback", categoryFilter, sortBy],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (sortBy) params.set("sort", sortBy);
      const res = await apiRequest("GET", `/api/feedback?${params.toString()}`);
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: { title: string; content: string; category: string }) => {
      const res = await apiRequest("POST", "/api/feedback", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      toast({ title: "Feedback submitted!", description: "Thanks for helping us improve." });
      setDialogOpen(false);
      setNewTitle(""); setNewContent(""); setNewCategory("general");
    },
    onError: () => toast({ title: "Failed to submit", variant: "destructive" }),
  });

  const voteMutation = useMutation({
    mutationFn: async (postId: string) => {
      const res = await apiRequest("POST", `/api/feedback/${postId}/vote`);
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/feedback"] }),
    onError: () => toast({ title: "Failed to vote", variant: "destructive" }),
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/feedback/${id}/status`, { status });
      return res.json();
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/feedback"] }),
    onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
  });

  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
      return;
    }
    setLocation("/hub");
  };

  return (
    <main className="flex h-full min-h-0 flex-col px-4 py-4 text-zinc-100 sm:px-6 sm:py-5">
      <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div>
          <h1 className="font-heading text-3xl font-bold uppercase tracking-wide text-white sm:text-4xl" data-testid="text-feedback-title">Feedback &amp; Ideas</h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button type="button" aria-label="Submit feedback" title="Submit feedback" className="h-11 w-11 shrink-0 rounded-full border border-orange-300/25 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-700 p-0 text-black transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-orange-200" data-testid="button-new-feedback">
                <Plus className="h-5 w-5" aria-hidden="true" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border border-white/15 bg-zinc-950/90 text-zinc-100 shadow-2xl backdrop-blur-2xl sm:max-w-lg">
              <DialogHeader className="pr-8">
                <DialogTitle className="font-heading text-2xl uppercase tracking-wide text-white">Submit Feedback</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Category</label>
                  <Select value={newCategory} onValueChange={(v) => setNewCategory(v as FeedbackCategory)}>
                    <SelectTrigger className="h-11 rounded-full border-white/[0.1] bg-white/[0.04] text-white focus:ring-orange-400" data-testid="select-feedback-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl border-white/15 bg-zinc-950 text-white">
                      {FEEDBACK_CATEGORIES.map(c => (
                        <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Title</label>
                  <Input
                    value={newTitle}
                    onChange={e => setNewTitle(e.target.value)}
                    placeholder="Short, descriptive title"
                    maxLength={200}
                    className="h-11 rounded-2xl border-white/[0.1] bg-white/[0.04] text-white placeholder:text-zinc-500 focus-visible:ring-orange-400"
                    data-testid="input-feedback-title"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-zinc-300">Description</label>
                  <Textarea
                    value={newContent}
                    onChange={e => setNewContent(e.target.value)}
                    placeholder="Describe the issue or idea in detail..."
                    rows={4}
                    className="resize-none rounded-2xl border-white/[0.1] bg-white/[0.04] text-white placeholder:text-zinc-500 focus-visible:ring-orange-400"
                    data-testid="input-feedback-content"
                  />
                </div>
                <Button className="min-h-11 w-full rounded-full border border-orange-300/25 bg-gradient-to-br from-orange-400 via-orange-500 to-orange-700 font-heading text-base uppercase tracking-wide text-black transition hover:brightness-110" onClick={() => {
                  if (!newTitle.trim() || !newContent.trim()) {
                    toast({ title: "Please fill in title and description", variant: "destructive" });
                    return;
                  }
                  createMutation.mutate({ title: newTitle, content: newContent, category: newCategory });
                }} disabled={createMutation.isPending} data-testid="button-submit-feedback">
                  {createMutation.isPending ? "Submitting..." : "Submit Feedback"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={goBack}
            aria-label="Go back to the previous page"
            title="Go back"
            className="h-11 w-11 shrink-0 rounded-full border border-white/[0.12] bg-white/[0.04] text-zinc-300 backdrop-blur-md transition-all hover:bg-white/[0.1] hover:text-white hover:ring-1 hover:ring-white/70 hover:shadow-[0_0_16px_rgba(255,255,255,0.38)] focus-visible:ring-2 focus-visible:ring-white"
            data-testid="button-feedback-back"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex shrink-0 items-center gap-2 py-3">
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-10 min-h-0 min-w-0 flex-1 rounded-full border-white/[0.1] bg-white/[0.04] text-xs text-zinc-200 focus:ring-orange-400 sm:h-11 sm:flex-none sm:w-48 sm:text-sm" data-testid="select-filter-category">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent className="rounded-2xl border-white/15 bg-zinc-950 text-white">
            <SelectItem value="all">All Categories</SelectItem>
            {FEEDBACK_CATEGORIES.map(c => (
              <SelectItem key={c} value={c}>{CATEGORY_LABELS[c]}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex h-10 shrink-0 overflow-hidden rounded-full border border-white/[0.1] bg-white/[0.04] p-0.5 text-xs sm:h-11 sm:text-sm">
          {(["top", "new"] as const).map(s => (
            <button
              key={s}
              onClick={() => setSortBy(s)}
              className={`rounded-full px-2.5 py-1.5 font-heading uppercase tracking-wide transition-colors sm:min-w-24 sm:px-3 ${sortBy === s ? "bg-orange-500 text-black" : "text-zinc-500 hover:bg-white/[0.08] hover:text-zinc-200"}`}
              data-testid={`button-sort-${s}`}
            >
              {s === "top" ? "Top Voted" : "Newest"}
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-1">
      {isLoading ? (
        <div className="space-y-1.5">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-[1.35rem] border border-white/[0.08] bg-white/[0.035]" />)}
        </div>
      ) : posts.length === 0 ? (
        <Card className="rounded-[1.35rem] border border-white/[0.1] bg-white/[0.035] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.055)]">
          <CardContent className="py-14 text-center">
            <Megaphone className="mx-auto mb-3 h-9 w-9 text-orange-400/70" />
            <p className="font-heading text-xl uppercase tracking-wide text-white">No feedback yet</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {posts.map(post => {
            const CatIcon = CATEGORY_ICONS[post.category] || Megaphone;
            return (
              <Card
                key={post.id}
                onClick={() => setSelectedPost(post)}
                className={`group relative cursor-pointer overflow-hidden rounded-[1.5rem] border text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.055)] backdrop-blur-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${post.category === "bug" ? "border-rose-300/[0.18] bg-rose-500/[0.035] hover:bg-rose-500/[0.06]" : post.category === "feature-request" ? "border-orange-300/[0.18] bg-orange-500/[0.035] hover:bg-orange-500/[0.06]" : post.category === "suggestion" ? "border-white/[0.14] bg-white/[0.04] hover:bg-white/[0.065]" : "border-white/[0.09] bg-white/[0.025] hover:bg-white/[0.045]"}`}
                data-testid={`card-feedback-${post.id}`}
              >
                <CardContent className="p-4 sm:p-6">
                  <div className="min-w-0">
                    <div className="flex min-w-0 flex-row flex-wrap items-center gap-2">
                      <button
                        onClick={event => {
                          event.stopPropagation();
                          voteMutation.mutate(post.id);
                        }}
                        disabled={voteMutation.isPending}
                        aria-label={`Upvote, ${post.voteCount} votes`}
                         className={`flex h-9 shrink-0 items-center justify-center gap-1 rounded-full border px-3 backdrop-blur-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-200 ${post.hasVoted ? "border-orange-200/70 bg-gradient-to-br from-orange-300 via-orange-500 to-orange-600 text-[#231006] shadow-[inset_0_1px_0_rgba(255,255,255,.45),0_3px_14px_rgba(249,115,22,.24)] hover:brightness-110" : "border-white/[0.14] bg-black/20 text-zinc-300 hover:border-white/25 hover:bg-white/[0.09] hover:text-white"}`}
                        data-testid={`button-vote-${post.id}`}
                      >
                         <ChevronUp className="h-4 w-4" />
                         <span className="text-xs font-semibold tabular-nums">{post.voteCount}</span>
                         <span className="text-[9px] font-semibold uppercase tracking-wider">Votes</span>
                      </button>

                      {!isAdmin && <StatusBadge status={post.status} />}
                      {isAdmin && (
                         <div className="shrink-0" onClick={event => event.stopPropagation()}>
                          <AdminStatusPicker
                            postId={post.id}
                            current={post.status}
                            onUpdate={val => statusMutation.mutate({ id: post.id, status: val })}
                          />
                        </div>
                      )}
                    </div>

                    <div className="mt-4 min-w-0 sm:mt-5">
                      <h3 className="font-heading text-xl uppercase leading-tight tracking-wide text-white sm:text-2xl" data-testid={`text-post-title-${post.id}`}>
                        {post.title}
                      </h3>
                      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-300 sm:text-[15px]">
                        {post.content}
                      </p>
                    </div>

                    <div className="mt-5 flex min-w-0 flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3.5">
                        <Badge variant="outline" className={`h-8 shrink-0 rounded-full px-3 py-0 text-[10px] font-semibold uppercase tracking-wide sm:text-[11px] ${CATEGORY_COLORS[post.category]}`}>
                          <CatIcon className="mr-1.5 h-3.5 w-3.5 shrink-0" />
                          {CATEGORY_LABELS[post.category]}
                        </Badge>
                        <button
                          onClick={event => {
                            event.stopPropagation();
                            setSelectedPost(post);
                          }}
                          className="flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/[0.12] bg-black/20 px-3 text-[10px] font-semibold uppercase tracking-wide text-zinc-300 transition-colors hover:border-white/[0.2] hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:text-[11px]"
                          data-testid={`button-toggle-comments-${post.id}`}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>Comment</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                        <span className="ml-auto flex min-w-0 items-center justify-end gap-1.5 text-[10px] text-zinc-400 sm:text-[11px]">
                          <span className="min-w-0 truncate">{post.authorName}</span>
                          <span className="shrink-0 text-zinc-600">·</span>
                          <span className="shrink-0 text-zinc-500">{new Date(post.createdAt!).toLocaleDateString()}</span>
                        </span>
                    </div>

                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      </div>
      <Dialog open={!!selectedPost} onOpenChange={open => !open && setSelectedPost(null)}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl border border-white/15 bg-zinc-950/95 text-zinc-100 shadow-2xl backdrop-blur-2xl sm:max-w-2xl">
          {selectedPost && (() => {
            const SelectedIcon = CATEGORY_ICONS[selectedPost.category] || Megaphone;
            const statusConfig = STATUS_CONFIG[selectedPost.status] ?? STATUS_CONFIG.open;
            const StatusIcon = statusConfig.icon;
            return (
              <div className="pr-2">
                <DialogHeader className="space-y-4 text-left">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={`h-8 rounded-full px-3 text-[10px] font-semibold uppercase tracking-wide sm:text-[11px] ${CATEGORY_COLORS[selectedPost.category]}`}>
                      <SelectedIcon className="mr-1.5 h-3.5 w-3.5" />
                      {CATEGORY_LABELS[selectedPost.category]}
                    </Badge>
                    <span className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10px] font-semibold uppercase tracking-wide sm:text-[11px] ${statusConfig.badgeClass}`}>
                      <StatusIcon className="h-3.5 w-3.5" />
                      {statusConfig.label}
                    </span>
                    <span className="ml-auto text-[11px] text-zinc-500">{new Date(selectedPost.createdAt!).toLocaleDateString()}</span>
                  </div>
                  <DialogTitle className="font-heading text-2xl uppercase leading-tight tracking-wide text-white sm:text-3xl">
                    {selectedPost.title}
                  </DialogTitle>
                  <p className="text-xs font-medium text-zinc-400">Posted by {selectedPost.authorName}</p>
                </DialogHeader>
                <div className="mt-5 rounded-2xl border border-white/[0.08] bg-white/[0.025] p-4 sm:p-5">
                  <p className="whitespace-pre-wrap break-words text-sm leading-7 text-zinc-200 sm:text-[15px]">{selectedPost.content}</p>
                </div>
                <div className="mt-5">
                  <div className="mb-3 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-orange-300" />
                    <h3 className="font-heading text-sm font-semibold uppercase tracking-wider text-white">Discussion</h3>
                  </div>
                  <CommentThread postId={selectedPost.id} />
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
      </div>
    </main>
  );
}
