import type {
  ConfirmHandoverRequest,
  Handover,
  HandoverView,
  MarkItemRequest,
  StartHandoverRequest,
} from "@/types";
import { baseApi } from "./baseApi";

export const handoversApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getHandovers: build.query<HandoverView[], void>({
      query: () => "/handovers",
      providesTags: ["Handover"],
    }),
    startHandover: build.mutation<Handover, StartHandoverRequest>({
      query: (body) => ({ url: "/handovers", method: "POST", body }),
      invalidatesTags: ["Handover"],
    }),
    markHandoverItem: build.mutation<Handover, MarkItemRequest>({
      query: (body) => ({ url: "/handovers/mark", method: "POST", body }),
      invalidatesTags: ["Handover"],
    }),
    confirmHandover: build.mutation<Handover, ConfirmHandoverRequest>({
      query: (body) => ({ url: "/handovers/confirm", method: "POST", body }),
      // Closing changes appointments, custody and the signed-in user's own permissions.
      invalidatesTags: [
        "Handover",
        "Record",
        "Leadership",
        "Member",
        "Home",
        "User",
      ],
    }),
  }),
});

export const {
  useGetHandoversQuery,
  useStartHandoverMutation,
  useMarkHandoverItemMutation,
  useConfirmHandoverMutation,
} = handoversApi;
