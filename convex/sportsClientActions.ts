import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";

/**
 * İstemciden tetiklenir: maç + oran çekimi aynı action zincirinde biter;
 * scheduler veya yanlış Convex URL ile “başladı” görünüp veri gelmemesi riskini azaltır.
 */
export const syncSportsFixturesFromClient = action({
  args: { sessionToken: v.string() },
  handler: async (
    ctx,
    args,
  ): Promise<{
    fixtures: {
      requests: number;
      created: number;
      updated: number;
      ingested: number;
      budgetBlocked?: boolean;
      budgetHitDuringSync?: boolean;
      budget?: { count: number; limit: number; remaining: number };
      lastError?: string;
    };
    odds: { requests: number; updated: number };
  }> => {
    await ctx.runQuery(internal.sports.checkSessionForSportsSync, {
      sessionToken: args.sessionToken,
    });
    const fixtures = await ctx.runAction(internal.sportsActions.fetchUpcomingMatches, {});
    const odds = await ctx.runAction(internal.sportsActions.fetchOdds, {});
    return { fixtures, odds };
  },
});
