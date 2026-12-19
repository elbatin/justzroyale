/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as antiCheat from "../antiCheat.js";
import type * as auth from "../auth.js";
import type * as aviator from "../aviator.js";
import type * as aviatorChat from "../aviatorChat.js";
import type * as badges from "../badges.js";
import type * as blackjack from "../blackjack.js";
import type * as chickenRoad from "../chickenRoad.js";
import type * as cosmetics from "../cosmetics.js";
import type * as crons from "../crons.js";
import type * as dailyBonus from "../dailyBonus.js";
import type * as email from "../email.js";
import type * as emailActions from "../emailActions.js";
import type * as errorHandling from "../errorHandling.js";
import type * as freeSpin from "../freeSpin.js";
import type * as gameStats from "../gameStats.js";
import type * as gatesOfOlympus from "../gatesOfOlympus.js";
import type * as horseRacing from "../horseRacing.js";
import type * as http from "../http.js";
import type * as leaderboard from "../leaderboard.js";
import type * as lib_apiFootball from "../lib/apiFootball.js";
import type * as lib_sportApi7 from "../lib/sportApi7.js";
import type * as lib_sportApi7Leagues from "../lib/sportApi7Leagues.js";
import type * as lib_sportsDerivedOdds from "../lib/sportsDerivedOdds.js";
import type * as maintenance from "../maintenance.js";
import type * as mines from "../mines.js";
import type * as moderation from "../moderation.js";
import type * as notifications from "../notifications.js";
import type * as parser from "../parser.js";
import type * as penalty from "../penalty.js";
import type * as plinko from "../plinko.js";
import type * as powerUp from "../powerUp.js";
import type * as profile from "../profile.js";
import type * as referral from "../referral.js";
import type * as roles from "../roles.js";
import type * as roulette from "../roulette.js";
import type * as rtpHelper from "../rtpHelper.js";
import type * as security from "../security.js";
import type * as sessions from "../sessions.js";
import type * as slotsConstants from "../slotsConstants.js";
import type * as sports from "../sports.js";
import type * as sportsActions from "../sportsActions.js";
import type * as sportsClientActions from "../sportsClientActions.js";
import type * as sweetBonanza from "../sweetBonanza.js";
import type * as tasks from "../tasks.js";
import type * as timeUtils from "../timeUtils.js";
import type * as tournaments from "../tournaments.js";
import type * as transactions from "../transactions.js";
import type * as xp from "../xp.js";
import type * as xpLevel from "../xpLevel.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  antiCheat: typeof antiCheat;
  auth: typeof auth;
  aviator: typeof aviator;
  aviatorChat: typeof aviatorChat;
  badges: typeof badges;
  blackjack: typeof blackjack;
  chickenRoad: typeof chickenRoad;
  cosmetics: typeof cosmetics;
  crons: typeof crons;
  dailyBonus: typeof dailyBonus;
  email: typeof email;
  emailActions: typeof emailActions;
  errorHandling: typeof errorHandling;
  freeSpin: typeof freeSpin;
  gameStats: typeof gameStats;
  gatesOfOlympus: typeof gatesOfOlympus;
  horseRacing: typeof horseRacing;
  http: typeof http;
  leaderboard: typeof leaderboard;
  "lib/apiFootball": typeof lib_apiFootball;
  "lib/sportApi7": typeof lib_sportApi7;
  "lib/sportApi7Leagues": typeof lib_sportApi7Leagues;
  "lib/sportsDerivedOdds": typeof lib_sportsDerivedOdds;
  maintenance: typeof maintenance;
  mines: typeof mines;
  moderation: typeof moderation;
  notifications: typeof notifications;
  parser: typeof parser;
  penalty: typeof penalty;
  plinko: typeof plinko;
  powerUp: typeof powerUp;
  profile: typeof profile;
  referral: typeof referral;
  roles: typeof roles;
  roulette: typeof roulette;
  rtpHelper: typeof rtpHelper;
  security: typeof security;
  sessions: typeof sessions;
  slotsConstants: typeof slotsConstants;
  sports: typeof sports;
  sportsActions: typeof sportsActions;
  sportsClientActions: typeof sportsClientActions;
  sweetBonanza: typeof sweetBonanza;
  tasks: typeof tasks;
  timeUtils: typeof timeUtils;
  tournaments: typeof tournaments;
  transactions: typeof transactions;
  xp: typeof xp;
  xpLevel: typeof xpLevel;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
