import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

/**
 * Convex Cron Jobs
 * 
 * Scheduled jobs for:
 * - Weekly leaderboard reset (Monday 00:00)
 * - Monthly leaderboard reset (1st of month 00:00)
 * - Weekly prize distribution (Monday morning)
 * 
 * Requirements: 10.2, 10.3, 10.12
 */

const crons = cronJobs();

/**
 * Weekly Leaderboard Reset
 * 
 * Runs every Monday at 00:00 UTC
 * Resets weekly leaderboard for new week
 * 
 * Requirements: 10.2
 */
crons.weekly(
  "Reset weekly leaderboard",
  { dayOfWeek: "monday", hourUTC: 0, minuteUTC: 0 },
  internal.leaderboard.resetWeeklyLeaderboard
);

/**
 * Monthly Leaderboard Reset
 * 
 * Runs on 1st of every month at 00:00 UTC
 * Resets monthly leaderboard for new month
 * 
 * Requirements: 10.3
 */
crons.monthly(
  "Reset monthly leaderboard",
  { day: 1, hourUTC: 0, minuteUTC: 0 },
  internal.leaderboard.resetMonthlyLeaderboard
);

/**
 * Weekly Prize Distribution
 * 
 * Runs every Monday at 00:30 UTC (30 minutes after reset)
 * Distributes prizes to top 50 users from previous week
 * 
 * Requirements: 10.12, 10.13, 10.14
 */
crons.weekly(
  "Distribute weekly prizes",
  { dayOfWeek: "monday", hourUTC: 0, minuteUTC: 30 },
  internal.leaderboard.distributeWeeklyPrizes
);

crons.interval(
  "Aviator recovery tick",
  { minutes: 1 },
  internal.aviator.recoverState
);

crons.interval(
  "Fetch upcoming sports matches",
  { hours: 3 },
  internal.sportsActions.fetchUpcomingMatches
);

crons.interval(
  "Fetch sports odds",
  { hours: 2 },
  internal.sportsActions.fetchOdds
);

crons.interval(
  "Fetch live sports scores",
  { minutes: 1 },
  internal.sportsActions.fetchLiveScores
);

crons.interval(
  "Settle finished sports matches",
  { minutes: 5 },
  internal.sports.settleFinishedMatches
);

crons.interval(
  "Handle postponed sports matches",
  { minutes: 30 },
  internal.sports.handlePostponedMatches
);

export default crons;
