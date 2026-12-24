import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, storeAuthToken } from "@/lib/queryClient";
import { Capacitor } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { track } from "@/lib/track";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Eye, EyeOff } from "lucide-react";
import logoLandscape from "@assets/PNG_image_auth_trimmed.png";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().optional(),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string().min(1, "Confirm your password"),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});
const previewRegisterSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

const NATIVE_OAUTH_PENDING_KEY = "playr1_oauth_pending";

function safeReturnPath(): string {
  const value = new URLSearchParams(window.location.search).get("returnTo");
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\") || value.includes("\\")) {
    return "/";
  }
  return /[\u0000-\u001f\u007f]/.test(value) ? "/" : value;
}

function createNativePkceVerifier(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

async function createNativePkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function ProviderSignInButtons({ previewMode = false }: { previewMode?: boolean }) {
  const { toast } = useToast();
  const [pendingProvider, setPendingProvider] = useState<"google" | "apple" | null>(null);
  const providersQuery = useQuery<{ google: boolean; apple: boolean }>({
    queryKey: ["/api/auth/oauth/providers"],
    queryFn: async () => {
      const response = await apiRequest("GET", "/api/auth/oauth/providers");
      return response.json();
    },
    enabled: !previewMode,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    const resetPending = () => setPendingProvider(null);
    window.addEventListener("focus", resetPending);
    window.addEventListener("playr1:oauth-return", resetPending);
    return () => {
      window.removeEventListener("focus", resetPending);
      window.removeEventListener("playr1:oauth-return", resetPending);
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("oauthError") !== "provider") return;
    toast({
      title: "Sign-in was not completed",
      description: "Please try again or use your email and password.",
      variant: "destructive",
    });
    params.delete("oauthError");
    const search = params.toString();
    window.history.replaceState(window.history.state, "", `${window.location.pathname}${search ? `?${search}` : ""}`);
  }, [toast]);

  const startSignIn = async (provider: "google" | "apple") => {
    if (previewMode || pendingProvider) return;
    if (!providersQuery.data?.[provider]) {
      toast({
        title: `${provider === "apple" ? "Apple" : "Google"} sign-in is unavailable`,
        description: "This sign-in option has not been configured yet.",
        variant: "destructive",
      });
      return;
    }

    setPendingProvider(provider);
    let nativeFlow = false;
    try {
      nativeFlow = Capacitor.isNativePlatform();
      const verifier = nativeFlow ? createNativePkceVerifier() : undefined;
      const codeChallenge = verifier ? await createNativePkceChallenge(verifier) : undefined;
      const response = await apiRequest("POST", `/api/auth/oauth/${provider}/start`, {
        client: nativeFlow ? "native" : "web",
        returnTo: safeReturnPath(),
        ...(codeChallenge ? { codeChallenge } : {}),
      });
      const result = await response.json() as { authorizationUrl: string; state: string };
      if (nativeFlow && verifier) {
        localStorage.setItem(NATIVE_OAUTH_PENDING_KEY, JSON.stringify({
          state: result.state,
          codeVerifier: verifier,
          returnTo: safeReturnPath(),
        }));
        await Browser.open({ url: result.authorizationUrl, presentationStyle: "fullscreen" });
      } else {
        window.location.assign(result.authorizationUrl);
      }
    } catch (error) {
      if (nativeFlow) localStorage.removeItem(NATIVE_OAUTH_PENDING_KEY);
      const message = error instanceof Error ? error.message.replace(/^\d+:\s*/, "") : "Please try again.";
      toast({ title: "Could not start sign-in", description: message, variant: "destructive" });
      setPendingProvider(null);
    }
  };

  if (previewMode) return null;

  const available = providersQuery.data;
  const isPending = pendingProvider !== null;
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#77716c]">
        <span className="h-px flex-1 bg-white/10" />
        <span>Or continue with</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button
          type="button"
          variant="outline"
          disabled={isPending || !available?.google}
          onClick={() => void startSignIn("google")}
          className="h-11 rounded-full border-[#6d452f] bg-[#11100f] text-[13px] font-semibold text-[#f5f2eb] transition-colors hover:border-[#f07836] hover:bg-[#1a1512] hover:text-white disabled:opacity-45"
          aria-label="Continue with Google"
          data-testid="button-google-sign-in"
        >
          {pendingProvider === "google" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <svg className="mr-2 h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.6h3.3c1.9-1.8 2.9-4.4 2.9-7.5Z" />
            <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.7-2.3l-3.3-2.6c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2H3v2.7A10 10 0 0 0 12 22Z" />
            <path fill="#FBBC05" d="M6.4 13.8a6 6 0 0 1 0-3.6V7.5H3a10 10 0 0 0 0 9l3.4-2.7Z" />
            <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.7 9.7 0 0 0 12 2a10 10 0 0 0-9 5.5l3.4 2.7C7.2 7.8 9.4 6 12 6Z" />
          </svg>
          Google
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending || !available?.apple}
          onClick={() => void startSignIn("apple")}
          className="h-11 rounded-full border-[#6d452f] bg-[#11100f] text-[13px] font-semibold text-[#f5f2eb] transition-colors hover:border-[#f07836] hover:bg-[#1a1512] hover:text-white disabled:opacity-45"
          aria-label="Continue with Apple"
          data-testid="button-apple-sign-in"
        >
          {pendingProvider === "apple" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          <svg className="mr-2 h-4 w-4 shrink-0 fill-white" viewBox="0 0 384 512" aria-hidden="true">
            <path d="M318.7 268.3c-.2-36.7 30-54.3 31.4-55.2-17.1-25-43.7-28.4-53.2-28.8-22.6-2.3-44.2 13.3-55.7 13.3-11.6 0-29.4-13-48.3-12.7-24.9.4-47.9 14.4-60.7 36.5-25.9 44.8-6.6 111 18.7 147.4 12.4 17.8 27.2 37.9 46.5 37.1 18.7-.7 25.8-12 48.5-12s29.1 12 48.7 11.6c20.1-.3 32.9-18.1 45.1-36 14.5-20.6 20.5-40.5 20.8-41.6-.5-.2-39.9-15.3-40.1-59.6ZM282.1 160.6c10.1-12.2 16.9-29.1 15-45.9-14.5.6-32 9.7-42.4 21.9-9.3 10.8-17.5 28-15.3 44.5 16.1 1.3 32.6-8.2 42.7-20.5Z" />
          </svg>
          Apple
        </Button>
      </div>
      {providersQuery.isSuccess && !available?.apple && (
        <p className="mt-2 text-center text-[10px] text-[#716b65]">
          Apple sign-in activates after its developer credentials are added.
        </p>
      )}
    </div>
  );
}

function LoginForm({
  onSwitch,
  previewMode = false,
  onPreviewLogin,
}: {
  onSwitch: () => void;
  previewMode?: boolean;
  onPreviewLogin?: () => void;
}) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginValues) => {
      const res = await apiRequest("POST", "/api/auth/login", data);
      return res.json();
    },
    onSuccess: (data) => {
      if (data?.token) storeAuthToken(data.token);
      const { token: _t, ...user } = data;
      queryClient.setQueryData(["/api/auth/user"], user);
      navigate(safeReturnPath());
    },
    onError: (error: Error) => {
      toast({ title: "Login failed", description: error.message.replace(/^\d+:\s*/, ""), variant: "destructive" });
    },
  });

  return (
    <Card className="w-full max-w-md rounded-none border-0 bg-transparent text-[#f5f2eb] shadow-none">
      <CardContent className="px-0 pb-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data) => {
            if (previewMode) {
              onPreviewLogin?.();
              return;
            }
            loginMutation.mutate(data);
          })} className="space-y-4">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="sr-only">Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      autoComplete="username"
                      placeholder="Email"
                      aria-label="Email"
                      data-testid="input-login-email"
                      className="auth-pill-input h-[58px] px-5 pr-5 text-[15px] text-[#f5f2eb] placeholder:text-[#88837e] focus-visible:ring-0 focus-visible:ring-offset-0"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="sr-only">Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Password"
                        aria-label="Password"
                        data-testid="input-login-password"
                        className="auth-pill-input h-[58px] px-5 pr-14 text-[15px] text-[#f5f2eb] placeholder:text-[#88837e] focus-visible:ring-0 focus-visible:ring-offset-0"
                        {...field}
                      />
                      <button
                        type="button"
                        className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-[#aaa39d] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
                        onClick={() => setShowPassword(!showPassword)}
                        data-testid="button-toggle-password"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button
              type="submit"
              className="h-[58px] w-full rounded-full border border-orange-300 bg-orange-500 text-[13px] font-bold tracking-[0.04em] text-black shadow-[0_8px_28px_rgba(249,115,22,0.22)] transition-colors hover:bg-orange-400 hover:text-black focus-visible:ring-2 focus-visible:ring-[#ffd0b5] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
              disabled={loginMutation.isPending}
              data-testid="button-login-submit"
            >
              {loginMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              {loginMutation.isPending ? "Signing in…" : "Sign In"}
            </Button>
          </form>
        </Form>
        <ProviderSignInButtons previewMode={previewMode} />
        <div className="mt-5 flex items-center justify-center gap-5 text-[13px]">
          <a
            href="/forgot-password"
            className="rounded-sm font-medium text-[#d9d3cd] transition-colors hover:text-[#ff9a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-4 focus-visible:ring-offset-black"
            data-testid="link-forgot-password"
          >
            Forgot Password
          </a>
          <span className="h-1 w-1 rounded-full bg-[#f07836]/70" aria-hidden="true" />
          <button
            type="button"
            onClick={onSwitch}
            className="rounded-sm font-medium text-[#d9d3cd] transition-colors hover:text-[#ff9a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-4 focus-visible:ring-offset-black"
            data-testid="button-switch-register"
          >
            {previewMode ? "Create new account" : "New Profile?"}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

function RegisterForm({
  onSwitch,
  previewMode = false,
  leadMagnetFlow = false,
  onPreviewRegister,
}: {
  onSwitch: () => void;
  previewMode?: boolean;
  leadMagnetFlow?: boolean;
  onPreviewRegister?: () => void;
}) {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const queryClient = useQueryClient();

  const compactAccountScreen = true;
  const form = useForm<any>({
    resolver: zodResolver(previewRegisterSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
    mode: "onSubmit",
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegisterValues) => {
      const { confirmPassword, ...payload } = data;
      const registrationPayload = {
        ...payload,
        firstName: "Player",
        ...(leadMagnetFlow ? {} : { startSevenDayOnboarding: true }),
      };
      const res = await apiRequest("POST", "/api/auth/register", registrationPayload);
      return res.json();
    },
    onSuccess: (data) => {
      if (data?.token) storeAuthToken(data.token);
      const { token: _t, ...user } = data;
      queryClient.setQueryData(["/api/auth/user"], user);
      track("signup", { userId: user?.id });
      if (!leadMagnetFlow) {
        navigate("/onboarding-profile");
        return;
      }
      navigate(safeReturnPath());
    },
    onError: (error: Error) => {
      toast({ title: "Registration failed", description: error.message.replace(/^\d+:\s*/, ""), variant: "destructive" });
    },
  });
  const previewFieldClass = "auth-pill-input h-[58px] px-5 text-[15px] text-[#f5f2eb] placeholder:text-[#88837e] focus-visible:ring-0 focus-visible:ring-offset-0";

  return (
    <Card className="w-full max-w-md rounded-none border-0 bg-transparent text-[#f5f2eb] shadow-none">
      <CardHeader className="px-0 pb-5 pt-0 text-left">
        {!compactAccountScreen && <div className="mb-3 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#f07836]">
          <span className="h-px w-7 bg-[#f07836]" />
          Start with the fundamentals
        </div>}
        <CardTitle className="font-heading text-4xl font-bold uppercase leading-none tracking-[0.04em] text-[#f5f2eb] sm:text-5xl" data-testid="text-register-title">Create Account</CardTitle>
        {!previewMode && leadMagnetFlow && (
          <CardDescription className="mt-2 text-sm text-[#a6a39c]">
            {leadMagnetFlow
              ? "Create an account to save your quiz results and see your personalized drills."
              : "Make your work count. Your player profile begins now."}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="px-0 pb-0">
        <Form {...form}>
          <form onSubmit={form.handleSubmit((data: RegisterValues) => {
            if (previewMode) {
              onPreviewRegister?.();
              return;
            }
            registerMutation.mutate(data);
          })} className="space-y-4">
            {!compactAccountScreen && <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className={previewMode ? "sr-only" : "text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]"}>First Name</FormLabel>
                    <FormControl>
                      <Input placeholder={previewMode ? "First name" : "First"} aria-label="First name" data-testid="input-register-firstname" className={previewMode ? previewFieldClass : "h-11 rounded-sm border-[#45433f] bg-[#201f1d] px-3 text-[15px] text-[#f5f2eb] placeholder:text-[#96928a] focus-visible:border-[#f07836] focus-visible:ring-[#f07836]/35 focus-visible:ring-offset-0"} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className={previewMode ? "sr-only" : "text-[11px] font-semibold uppercase tracking-[0.14em] text-[#d7d3cb]"}>Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder={previewMode ? "Last name" : "Last"} aria-label="Last name" data-testid="input-register-lastname" className={previewMode ? previewFieldClass : "h-11 rounded-sm border-[#45433f] bg-[#201f1d] px-3 text-[15px] text-[#f5f2eb] placeholder:text-[#96928a] focus-visible:border-[#f07836] focus-visible:ring-[#f07836]/35 focus-visible:ring-offset-0"} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className={compactAccountScreen ? "sr-only" : "text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]"}>Email</FormLabel>
                  <FormControl>
                    <Input type="email" autoComplete="email" placeholder={compactAccountScreen ? "Email" : "you@example.com"} aria-label="Email" data-testid="input-register-email" className={compactAccountScreen ? previewFieldClass : "h-11 rounded-sm border-[#45433f] bg-[#201f1d] px-4 text-[15px] text-[#f5f2eb] placeholder:text-[#96928a] focus-visible:border-[#f07836] focus-visible:ring-[#f07836]/35 focus-visible:ring-offset-0"} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className={compactAccountScreen ? "sr-only" : "text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]"}>Password</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder={compactAccountScreen ? "Password (8+ characters)" : "Min. 8 characters"}
                        data-testid="input-register-password"
                        aria-label="Password"
                        className={compactAccountScreen ? `${previewFieldClass} pr-14` : "h-11 rounded-sm border-[#45433f] bg-[#201f1d] px-4 pr-12 text-[15px] text-[#f5f2eb] placeholder:text-[#96928a] focus-visible:border-[#f07836] focus-visible:ring-[#f07836]/35 focus-visible:ring-offset-0"}
                        {...field}
                      />
                      <button
                        type="button"
                        className={`absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-[#a6a39c] transition-colors hover:text-[#f5f2eb] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07836] ${compactAccountScreen ? "rounded-full" : "rounded-sm focus-visible:ring-offset-2 focus-visible:ring-offset-[#201f1d]"}`}
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        data-testid="button-toggle-register-password"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!compactAccountScreen && <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d7d3cb]">Confirm Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Re-enter password" data-testid="input-register-confirm" className="h-11 rounded-sm border-[#45433f] bg-[#201f1d] px-4 text-[15px] text-[#f5f2eb] placeholder:text-[#96928a] focus-visible:border-[#f07836] focus-visible:ring-[#f07836]/35 focus-visible:ring-offset-0" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />}
            <Button type="submit" className={compactAccountScreen ? "h-[58px] w-full rounded-full border border-orange-300 bg-orange-500 text-[13px] font-bold tracking-[0.04em] text-black shadow-[0_8px_28px_rgba(249,115,22,0.22)] transition-colors hover:bg-orange-400 hover:text-black focus-visible:ring-2 focus-visible:ring-[#ffd0b5] focus-visible:ring-offset-2 focus-visible:ring-offset-black" : "mt-1 h-12 w-full rounded-sm border-[#f07836] bg-[#f07836] text-[12px] font-bold uppercase tracking-[0.17em] text-[#17120f] transition-colors hover:bg-[#ff8b4b] hover:text-[#17120f] focus-visible:ring-2 focus-visible:ring-[#ffd0b5] focus-visible:ring-offset-2 focus-visible:ring-offset-[#171716]"} disabled={registerMutation.isPending} data-testid="button-register-submit">
              {registerMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {compactAccountScreen ? "Create Account" : "Create your player profile"}
            </Button>
          </form>
        </Form>
        <ProviderSignInButtons previewMode={previewMode} />
        <div className={compactAccountScreen ? "mt-5 flex items-center justify-center gap-2 text-[13px] text-[#d9d3cd]" : "mt-6 border-t border-[#393835] pt-5 text-sm text-[#a6a39c]"}>
          Already on PLAYR1?{" "}
          <button onClick={onSwitch} className={compactAccountScreen ? "rounded-sm font-medium text-[#d9d3cd] transition-colors hover:text-[#ff9a5e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9a5e] focus-visible:ring-offset-4 focus-visible:ring-offset-black" : "rounded-sm font-semibold text-[#f5f2eb] underline decoration-[#f07836] decoration-2 underline-offset-4 transition-colors hover:text-[#f07836] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07836] focus-visible:ring-offset-4 focus-visible:ring-offset-[#171716]"} data-testid="button-switch-login">
            Sign in
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AuthPage({
  previewMode = false,
  initialMode,
  onPreviewLogin,
  onPreviewRegister,
  onPreviewModeChange,
}: {
  previewMode?: boolean;
  initialMode?: "login" | "register";
  onPreviewLogin?: () => void;
  onPreviewRegister?: () => void;
  onPreviewModeChange?: (mode: "login" | "register") => void;
}) {
  const [mode, setMode] = useState<"login" | "register">(() =>
    initialMode ?? (new URLSearchParams(window.location.search).get("mode") === "register" ? "register" : "login")
  );
  const [, navigate] = useLocation();
  const leadMagnetFlow = new URLSearchParams(window.location.search).get("flow") === "lead-magnet";

  return (
    <div
      className="flex min-h-[100dvh] w-full items-center justify-center bg-black px-5 py-12 text-[#f5f2eb] safe-area-inset sm:px-8"
      data-testid="page-auth"
    >
      <main className="w-full max-w-[340px] sm:max-w-[400px]">
        <img
          src={logoLandscape}
          alt="PLAYR1"
          className="mx-auto mb-11 h-12 w-[200px] max-w-[72%] object-contain object-center mix-blend-screen sm:mb-12 sm:h-[58px] sm:w-[228px]"
          data-testid="img-auth-logo"
        />
        <section aria-label={mode === "login" ? "Sign in" : "Create account"}>
          {mode === "login" ? (
            <LoginForm
              onSwitch={() => {
                if (previewMode || leadMagnetFlow) {
                  setMode("register");
                  if (previewMode) onPreviewModeChange?.("register");
                } else {
                  setMode("register");
                  const params = new URLSearchParams(window.location.search);
                  params.set("mode", "register");
                  navigate(`/auth?${params.toString()}`);
                }
              }}
              previewMode={previewMode}
              onPreviewLogin={onPreviewLogin}
            />
          ) : (
            <RegisterForm
              onSwitch={() => {
                setMode("login");
                if (previewMode) onPreviewModeChange?.("login");
                else if (!leadMagnetFlow) {
                  const params = new URLSearchParams(window.location.search);
                  params.delete("mode");
                  navigate(params.toString() ? `/auth?${params.toString()}` : "/auth");
                }
              }}
              previewMode={previewMode}
              leadMagnetFlow={leadMagnetFlow}
              onPreviewRegister={onPreviewRegister}
            />
          )}
        </section>
      </main>
    </div>
  );
}
