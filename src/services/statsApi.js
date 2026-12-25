import { baseApi } from "../app/baseApi";
import { normalizePublicStats } from "../utils/publicStats";

export const statsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Real product/review counts + testimonials for the home page.
    // Normalised so missing/zero values arrive as null/[] and the UI
    // hides those claims instead of inventing numbers.
    getPublicStats: build.query({
      query: () => "/api/stats/public",
      transformResponse: normalizePublicStats,
    }),
  }),
});

export const { useGetPublicStatsQuery } = statsApi;
