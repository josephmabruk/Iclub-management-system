import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { ROUTES } from "@/constants";
import { env } from "@/lib/env";
import { clearToken, getToken } from "@/lib/token";

type Failure = { code?: string; message?: string; details?: unknown };

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiUrl,
  prepareHeaders: (headers) => {
    const token = getToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

/** Validation failures list their reasons in `details`. */
const toMessage = ({ message, details }: Failure) =>
  Array.isArray(details) ? details.join(". ") : message;

const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  const hadToken = Boolean(getToken());
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result.error) {
    // An expired token: forget it and start again at sign-in.
    if (result.error.status === 401 && hadToken) {
      clearToken();
      window.location.assign(ROUTES.login);
    }
    const body = result.error.data as { error?: Failure } | undefined;
    if (body?.error && typeof result.error.status === "number") {
      return {
        error: {
          status: result.error.status,
          data: { ...body.error, message: toMessage(body.error) },
        },
      };
    }
    return result;
  }

  const body = result.data as
    { success?: boolean; data?: unknown } | null | undefined;
  return body?.success === true
    ? { data: body.data, meta: result.meta }
    : result;
};

/**
 * The single RTK Query API that talks to your backend.
 * Each feature adds its endpoints with `baseApi.injectEndpoints`.
 */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: [
    "User",
    "Project",
    "Member",
    "Home",
    "Leadership",
    "Activity",
    "Attendance",
    "Finance",
    "Record",
    "Handover",
  ],
  endpoints: () => ({}),
});
