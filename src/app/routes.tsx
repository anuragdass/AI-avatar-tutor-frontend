import type { RouteObject } from "react-router"
import { FullPageSpinner } from "@/components/app/full-page-spinner"
import { RequireUser } from "@/features/auth/require-user"
import { AppLayout } from "./app-layout"
import { ErrorPage, NotFoundPage } from "./error-page"

/** Pages load when they are first opened, so the first visit downloads less. */
export const routes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <FullPageSpinner />,
    children: [
      {
        lazy: async () => ({
          Component: (await import("@/features/auth/auth-layout")).AuthLayout,
        }),
        children: [
          {
            path: "login",
            lazy: async () => ({
              Component: (await import("@/features/auth/login-page")).LoginPage,
            }),
          },
          {
            path: "register",
            lazy: async () => ({
              Component: (await import("@/features/auth/register-page"))
                .RegisterPage,
            }),
          },
          {
            path: "forgot-password",
            lazy: async () => ({
              Component: (await import("@/features/auth/forgot-password-page"))
                .ForgotPasswordPage,
            }),
          },
          // Emails link to the next two.
          {
            path: "reset-password",
            lazy: async () => ({
              Component: (await import("@/features/auth/reset-password-page"))
                .ResetPasswordPage,
            }),
          },
          {
            path: "verify-email",
            lazy: async () => ({
              Component: (await import("@/features/auth/verify-email-page"))
                .VerifyEmailPage,
            }),
          },
        ],
      },
      {
        element: (
          <RequireUser>
            <AppLayout />
          </RequireUser>
        ),
        children: [
          {
            index: true,
            lazy: async () => ({
              Component: (await import("@/features/spaces/home-page")).HomePage,
            }),
          },
          {
            path: "spaces/:spaceId",
            lazy: async () => ({
              Component: (await import("@/features/spaces/space-page"))
                .SpacePage,
            }),
          },
          {
            path: "spaces/:spaceId/sessions/:sessionId",
            lazy: async () => ({
              Component: (await import("@/features/sessions/session-page"))
                .SessionPage,
            }),
          },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]
