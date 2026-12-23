import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Loader2, Mail } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import logoLandscape from "@assets/PNG_image_auth_trimmed.png";

const forgotSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const mutation = useMutation({
    mutationFn: async (data: ForgotValues) => {
      await apiRequest("POST", "/api/auth/forgot-password", data);
    },
    onSuccess: () => setSent(true),
    onError: (error: Error) => {
      toast({
        title: "Couldn't send reset link",
        description: error.message.replace(/^\d+:\s*/, ""),
        variant: "destructive",
      });
    },
  });

  return (
    <div
      className="flex min-h-[100dvh] w-full items-center justify-center bg-black px-5 py-12 text-[#f5f2eb] safe-area-inset sm:px-8"
      data-testid="page-forgot-password"
    >
      <main className="w-full max-w-[340px] sm:max-w-[400px]">
        <img
          src={logoLandscape}
          alt="PLAYR1"
          className="mx-auto mb-11 h-12 w-[200px] max-w-[72%] object-contain object-center mix-blend-screen sm:mb-12 sm:h-[58px] sm:w-[228px]"
          data-testid="img-forgot-password-logo"
        />
        <section aria-labelledby={sent ? "text-check-email-title" : "text-forgot-title"}>
          {sent ? (
            <div className="space-y-5 text-center" aria-live="polite">
              <Mail className="mx-auto h-7 w-7 text-[#f07836]" aria-hidden="true" />
              <div className="space-y-2">
                <h1 id="text-check-email-title" className="font-heading text-3xl font-bold uppercase leading-tight" data-testid="text-check-email-title">
                  Check your email
                </h1>
                <p className="text-sm leading-relaxed text-[#a6a39c]">
                  If an account exists with that email, we sent a reset link. Check your inbox and spam folder.
                </p>
              </div>
              <button
                type="button"
                onClick={() => { setSent(false); form.reset(); }}
                className="text-[13px] font-medium text-[#d9d3cd] transition-colors hover:text-[#ff9a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-4 focus-visible:ring-offset-black"
                data-testid="button-try-another"
              >
                Try a different email
              </button>
              <div>
                <Link href="/auth" className="text-[13px] font-medium text-[#d9d3cd] transition-colors hover:text-[#ff9a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-4 focus-visible:ring-offset-black" data-testid="link-back-login">
                  Back to sign in
                </Link>
              </div>
            </div>
          ) : (
            <>
              <header className="mb-6 space-y-2 text-center">
                <h1 id="text-forgot-title" className="font-heading text-3xl font-bold uppercase leading-tight" data-testid="text-forgot-title">
                  Forgot password
                </h1>
                <p className="text-sm leading-relaxed text-[#a6a39c]">
                  Enter your email and we’ll send a link to reset your password.
                </p>
              </header>
              <Form {...form}>
                <form onSubmit={form.handleSubmit((data) => mutation.mutate(data))} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem className="space-y-1.5">
                        <FormLabel className="sr-only">Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            autoComplete="email"
                            placeholder="Email"
                            aria-label="Email"
                            data-testid="input-forgot-email"
                            className="auth-pill-input h-[58px] px-5 text-[15px] text-[#f5f2eb] placeholder:text-[#88837e] focus-visible:ring-0 focus-visible:ring-offset-0"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="h-[58px] w-full rounded-full border border-orange-300 bg-orange-500 text-[13px] font-bold tracking-[0.04em] text-black shadow-[0_8px_28px_rgba(249,115,22,0.22)] transition-colors hover:bg-orange-400 hover:text-black focus-visible:ring-2 focus-visible:ring-[#ffd0b5] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                    disabled={mutation.isPending}
                    data-testid="button-send-reset"
                  >
                    {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    {mutation.isPending ? "Sending…" : "Send Reset Link"}
                  </Button>
                </form>
              </Form>
              <div className="mt-5 text-center">
                <Link href="/auth" className="text-[13px] font-medium text-[#d9d3cd] transition-colors hover:text-[#ff9a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-4 focus-visible:ring-offset-black" data-testid="link-back-login-form">
                  Back to sign in
                </Link>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
