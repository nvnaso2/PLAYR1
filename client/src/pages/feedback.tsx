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
  CheckCircle2, Clock, Circle, BookOpen, XCircle, Send, ChevronDown, ChevronRight, X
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
    label: "Done ✓",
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
      <span className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-white/[0.14] bg-black/20 px-2.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,.06)]">
        <Icon className="w-3 h-3" />
        {cfg.label}
      </span>
    </div>
  );
}

// ─── Admin Status Picker ──────────────────────────────────────────────────────
function AdminStatusPicker({ postId, current, onUpdate }: { postId: string; current: string; onUpdate: (val: string) => void }) {
  return (
    <div className="flex min-w-0 shrink-0 items-center gap-1">
      {FEEDBACK_STATUSES.map(s => {
        const cfg = STATUS_CONFIG[s];
        const Icon = cfg.icon;
        const isActive = s === current;
        return (
          <button
            key={s}
            onClick={() => onUpdate(s)}
            aria-label={`Set status to ${cfg.label}`}
            title={cfg.label}
            className={`flex h-8 min-w-8 shrink-0 items-center justify-center gap-0.5 rounded-full border px-1.5 text-[8px] font-semibold leading-none transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 sm:gap-1 sm:px-2 sm:text-[9px] ${isActive ? `${cfg.btnClass} ring-1 ${cfg.ringClass} shadow-[inset_0_1px_0_rgba(255,255,255,.12)]` : `${cfg.btnClass} opacity-70 hover:opacity-100`}`}
            data-testid={`button-status-${s}-${postId}`}
          >
            <Icon className="w-3 h-3" />
            <span>{s === "in-review" ? "Review" : s === "planned" ? "Plan" : s === "done" ? "Done" : cfg.label}</span>
          </button>
        );
      })}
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
          {[1, 2].map(i => <Skeleton key={i} className="h-10 w-full rounded bg-zinc-800" />)}
        </div>
      ) : comments.length > 0 ? (
        <div className="space-y-2">
          {comments.map(c => (
            <div key={c.id} className="group flex gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3" data-testid={`comment-${c.id}`}>
              <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                <AvatarFallback className="bg-orange-500/10 text-xs text-orange-300">
                  {(c.authorName || "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold text-zinc-200">{c.authorName}</span>
                  <span className="text-[10px] text-zinc-600">
                    {new Date(c.createdAt!).toLocaleDateString()}
                  </span>
                  {(isAdmin || c.userId === user?.id) && (
                    <button
                      onClick={() => deleteMutation.mutate(c.id)}
                      className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-zinc-500 opacity-0 transition-all hover:bg-white/[0.08] hover:text-red-300 group-hover:opacity-100 focus-visible:opacity-100"
                      data-testid={`button-delete-comment-${c.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-sm text-zinc-400">{c.content}</p>
              </div>
            </div>
          ))}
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
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());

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

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/feedback/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/feedback"] });
      toast({ title: "Post deleted" });
    },
    onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
  });

  const toggleComments = (id: string) => {
    setExpandedComments(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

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
            const isExpanded = expandedComments.has(post.id);
            return (
              <Card key={post.id} className="group rounded-[1.35rem] border border-white/[0.1] bg-white/[0.035] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,.055)] backdrop-blur-xl transition-colors hover:border-white/[0.18] hover:bg-white/[0.045]" data-testid={`card-feedback-${post.id}`}>
                <CardContent className="p-3.5 sm:p-5">
                  <div className="min-w-0">
                    {/* Compact action row */}
                    <div className="flex min-w-0 items-center gap-1.5">
                      <button
                        onClick={() => voteMutation.mutate(post.id)}
                        disabled={voteMutation.isPending}
                        aria-label={`Upvote, ${post.voteCount} votes`}
                        className={`flex h-8 shrink-0 items-center justify-center gap-0.5 rounded-full border px-2.5 backdrop-blur-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${post.hasVoted ? "border-white/30 bg-white/[0.14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.16)]" : "border-white/[0.14] bg-black/20 text-zinc-300 hover:border-white/25 hover:bg-white/[0.09] hover:text-white"}`}
                        data-testid={`button-vote-${post.id}`}
                      >
                         <ChevronUp className="h-4 w-4" />
                         <span className="text-xs font-semibold tabular-nums">{post.voteCount}</span>
                      </button>

                      {!isAdmin && <StatusBadge status={post.status} />}
                      {isAdmin && (
                        <>
                          <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            <AdminStatusPicker
                              postId={post.id}
                              current={post.status}
                              onUpdate={val => statusMutation.mutate({ id: post.id, status: val })}
                            />
                          </div>
                          <button
                            onClick={() => deleteMutation.mutate(post.id)}
                            aria-label="Delete feedback"
                            title="Delete feedback"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.1] bg-black/20 text-zinc-500 transition-all hover:border-rose-300/30 hover:bg-rose-400/[0.1] hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                            data-testid={`button-delete-${post.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>

                    {/* Full-width feedback content */}
                    <div className="mt-2.5 min-w-0">
                      <h3 className="font-heading text-lg uppercase leading-snug tracking-wide text-white" data-testid={`text-post-title-${post.id}`}>
                        {post.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-zinc-300">
                        {post.content}
                      </p>
                    </div>

                    {/* Compact footer: category, comments, author and date */}
                    <div className="mt-2.5 flex min-w-0 items-center gap-1.5">
                        <Badge variant="outline" className={`h-7 shrink-0 rounded-full px-2 py-0 text-[9px] font-semibold uppercase tracking-wide sm:text-[10px] ${CATEGORY_COLORS[post.category]}`}>
                          <CatIcon className="mr-1 h-3 w-3 shrink-0" />
                          {CATEGORY_LABELS[post.category]}
                        </Badge>
                        <button
                          onClick={() => toggleComments(post.id)}
                          className="flex h-7 shrink-0 items-center gap-1 rounded-full border border-white/[0.12] bg-black/20 px-2 text-[9px] font-semibold uppercase tracking-wide text-zinc-300 transition-colors hover:border-white/[0.2] hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:gap-1.5 sm:px-2.5 sm:text-[10px]"
                          data-testid={`button-toggle-comments-${post.id}`}
                        >
                          <MessageSquare className="h-3 w-3" />
                          <span>Comments</span>
                          {isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                        </button>
                        <span className="ml-auto flex min-w-0 items-center justify-end gap-1.5 text-[10px] text-zinc-400 sm:text-[11px]">
                          <span className="min-w-0 truncate">{post.authorName}</span>
                          <span className="shrink-0 text-zinc-600">·</span>
                          <span className="shrink-0 text-zinc-500">{new Date(post.createdAt!).toLocaleDateString()}</span>
                        </span>
                    </div>

                    {isExpanded && <CommentThread postId={post.id} />}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      </div>
      </div>
    </main>
  );
}
