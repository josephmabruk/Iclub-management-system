import type {
  LoginRequest,
  SignupRequest,
  User,
  InvitationInfo,
  AcceptInvitationRequest,
} from "@/types";
import { clearToken, setToken } from "@/lib/token";
import { baseApi } from "./baseApi";

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query<User, void>({
      query: () => "/users/me",
      providesTags: ["User"],
    }),
    login: build.mutation<User, LoginRequest>({
      queryFn: async (body, _api, _extra, baseQuery) => {
        clearToken();
        const signin = await baseQuery({
          url: "/auth/signin",
          method: "POST",
          body,
        });
        if (signin.error) return { error: signin.error };
        setToken((signin.data as { access_token: string }).access_token);

        const me = await baseQuery("/users/me");
        if (me.error) return { error: me.error };
        return { data: me.data as User };
      },
      // Put the user straight into the `getMe` cache so guarded pages render immediately.
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        try {
          const { data: user } = await queryFulfilled;
          dispatch(authApi.util.upsertQueryData("getMe", undefined, user));
        } catch {
          // The error is exposed through the mutation hook.
        }
      },
    }),
    signup: build.mutation<User, SignupRequest>({
      queryFn: async (body, _api, _extra, baseQuery) => {
        clearToken();
        const signup = await baseQuery({
          url: "/auth/signup",
          method: "POST",
          body,
        });
        if (signup.error) return { error: signup.error };

        // Signup gives no token, so sign in with the same details.
        const signin = await baseQuery({
          url: "/auth/signin",
          method: "POST",
          body: { email: body.email, password: body.password },
        });
        if (signin.error) return { error: signin.error };
        setToken((signin.data as { access_token: string }).access_token);

        const me = await baseQuery("/users/me");
        if (me.error) return { error: me.error };
        return { data: me.data as User };
      },
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        try {
          const { data: user } = await queryFulfilled;
          dispatch(authApi.util.upsertQueryData("getMe", undefined, user));
        } catch {
          // The error is exposed through the mutation hook.
        }
      },
    }),
    acceptInvitation: build.mutation<User, AcceptInvitationRequest>({
      query: (body) => ({
        url: "/auth/accept-invitation",
        method: "POST",
        body,
      }),
      onQueryStarted: async (_body, { dispatch, queryFulfilled }) => {
        try {
          const { data: user } = await queryFulfilled;
          dispatch(authApi.util.upsertQueryData("getMe", undefined, user));
        } catch {
          // The error is exposed through the mutation hook
        }
      },
    }),
    getInvitationInfo: build.query<InvitationInfo, string>({
      query: (token) => `/invitations/info?token=${encodeURIComponent(token)}`,
    }),
    logout: build.mutation<void, void>({
      // The backend has no logout route: forgetting the token is the logout.
      queryFn: () => {
        clearToken();
        return { data: undefined };
      },
    }),
  }),
});

export const {
  useGetMeQuery,
  useLoginMutation,
  useSignupMutation,
  useLogoutMutation,
  useAcceptInvitationMutation,
  useGetInvitationInfoQuery,
} = authApi;
