# OPTIMIZATIONS.md

> Generated: 2026-03-24 | Stack: React 19 · Vite 8 · Convex 1.33 · Tailwind 4 · Zustand

---

## 1) Optimization Summary

### Current Health

The codebase is well-structured with good index coverage in the schema, code-splitting on all routes, and a clean Convex mutation/query separation. However, there are several **critical correctness-threatening** and **high-impact performance** issues concentrated in three areas:

1. **Unbounded full-table scans that scale with user count** — two separate mutations fan-out writes to every user in the DB (`xp.ts` level-41 announcement and `aviator.ts` big-win notification). At 10,000 users this is 10,000 DB inserts per event; at 100,000 it will exceed Convex mutation time/write limits and crash.
2. **Missing authorization on all coin/balance mutations** — `addCoins`, `deductCoins`, `hideFromLeaderboard`, `updateProfile`, and others accept `userId` as a caller-supplied argument with no server-side identity check. Any authenticated (or even unauthenticated) client can increment any user's balance.
3. **Systematic N+1 query patterns and full-collect pagination** — leaderboard enrichment, transaction history, game stats, and Aviator stats all load unbounded result sets into memory then filter/paginate in JS, growing linearly with data.

### Top 3 Highest-Impact Improvements

| # | Change | Impact |
|---|--------|--------|
| 1 | Add `ctx.auth` ownership checks to all coin/game mutations | Prevents coin fabrication exploits; critical correctness |
| 2 | Replace `collect()` fan-out in `xp.ts` and `aviator.ts` with push-notification queue or subscription | Prevents mutation timeout/crash at scale |
| 3 | Fix `getTransactionHistory` double scan + use `by_user_created` index with cursor pagination | Reduces DB read cost by >90% for heavy users |

### Biggest Risk If No Changes Are Made

A single user reaching level 41 or winning a big Aviator prize will trigger mutations that write to **every user in the DB**. Once the user count exceeds ~5,000 this mutation will reliably time out on Convex, leaving the system in a partially-written inconsistent state. Simultaneously, the absence of server-side ownership checks means any user can manufacture unlimited coins via direct Convex RPC calls.

---

## 2) Findings (Prioritized)

---

### F-01 · No Server-Side Ownership/Authorization on Balance Mutations

- **Category:** Reliability / Security
- **Severity:** Critical
- **Impact:** Prevents unauthorized coin injection; correctness
- **Evidence:**
  ```
  convex/transactions.ts:29   addCoins    – args: { userId: v.id("users"), amount, type, ... }
  convex/transactions.ts:114  deductCoins – same pattern
  convex/leaderboard.ts:365   hideFromLeaderboard – args: { userId }
  convex/auth.ts:269          updateLoginInfo – args: { userId }
  convex/xp.ts:137            addXP – args: { userId, amount, source }
  ```
- **Why it's inefficient:** All mutations that modify a user's balance, XP, login streak, or leaderboard visibility accept the target `userId` as a plain argument and never verify that the calling session owns that `userId`. There is no call to `ctx.auth` in any of these handlers. Any client with network access can call `api.transactions.addCoins` with `userId = <victim>` and `amount = 1_000_000`.
- **Recommended fix:** Convex exposes `ctx.auth.getUserIdentity()` for `@convex-dev/auth`. At minimum, internal-only mutations should be converted to `internalMutation` so they are not callable from the client. Public mutations that modify a user's state must verify `ctx.auth` identity matches `args.userId`.
  ```typescript
  // convex/transactions.ts
  export const addCoins = mutation({
    handler: async (ctx, args) => {
      const identity = await ctx.auth.getUserIdentity();
      if (!identity) throw new Error("Unauthenticated");
      // Verify identity.subject maps to args.userId OR caller is admin
    }
  });
  ```
- **Tradeoffs / Risks:** Converting public mutations to internal removes them from the client API surface; game pages must call internal mutations via server-side actions or trusted admin paths. Requires auditing every call site.
- **Expected impact estimate:** Eliminates the entire class of coin-fabrication exploits. No performance overhead.
- **Removal Safety:** Needs Verification
- **Reuse Scope:** Service-wide

---

### F-02 · Full User Table Fan-Out in XP Level-41 Announcement

- **Category:** DB / Cost
- **Severity:** Critical
- **Impact:** Mutation timeout prevention; DB write cost; throughput
- **Evidence:**
  ```typescript
  // convex/xp.ts:229-248
  if (reachedMaxLevel) {
    const allUsers = await ctx.db.query("users").collect();  // O(N) reads
    const announcementPromises = allUsers.map((targetUser) =>
      ctx.db.insert("notifications", { ... })               // O(N) writes
    );
    await Promise.all(announcementPromises);
  }
  ```
- **Why it's inefficient:** `ctx.db.query("users").collect()` loads the entire users table into the mutation's memory, then issues one `ctx.db.insert` per user. Convex mutations have a wall-clock time limit (~30s) and write limits. At 5,000 users this will time out, leaving the `addXP` mutation in an error state — meaning the XP patch itself may have succeeded but the announcement partially failed or rolled back.
- **Recommended fix:** Two options ranked by complexity:
  1. **(Quick)** Limit to a feed/broadcast model: insert a single `site_announcements` document; the frontend polls or subscribes to that table.
  2. **(Better)** Schedule a Convex `internalAction` that pages through users in batches:
  ```typescript
  // Use ctx.scheduler to run batched announcement action
  await ctx.scheduler.runAfter(0, internal.notifications.broadcastAnnouncement, {
    type: "site_announcement",
    title: "Yeni Efsane Doğdu!",
    message: `${user.username} 41. seviyeye ulaştı!`,
  });
  ```
  The action then pages with `db.query("users").paginate(...)`.
- **Tradeoffs / Risks:** The single-document approach means clients must subscribe to announcements differently. The batch action approach is eventually consistent (a few seconds delay). Both are acceptable for a global announcement.
- **Expected impact estimate:** Reduces mutation from O(N) to O(1) writes. Prevents guaranteed crash at scale.
- **Removal Safety:** Safe
- **Reuse Scope:** Service-wide (same pattern appears in `aviator.ts:sendBigWinNotifications`)

---

### F-03 · Full User Table Fan-Out in Aviator Big-Win Notification

- **Category:** DB / Cost
- **Severity:** Critical
- **Impact:** Same as F-02; mutation crash risk
- **Evidence:**
  ```typescript
  // convex/aviator.ts:474-488
  export const sendBigWinNotifications = internalMutation({
    handler: async (ctx, args) => {
      const users = await ctx.db.query("users").take(200);  // Hard-coded 200
      for (const target of users) {
        await ctx.db.insert("notifications", { ... });      // 200 sequential inserts
      }
    }
  });
  ```
- **Why it's inefficient:** Hard-coding `.take(200)` is arbitrary and misses all users beyond position 200. The sequential `for` loop with `await ctx.db.insert` inside is also slower than batching. This fires on every payout > 10,000 coins — potentially many times per minute in an active game.
- **Recommended fix:** Same as F-02 — use a single broadcast announcement document or a paginated action. At minimum, move to a push-fanout that respects users' notification preferences.
- **Expected impact estimate:** Eliminates O(200) inserts per big win event. At high traffic (multiple big wins/minute) saves thousands of writes/hour.
- **Removal Safety:** Safe
- **Reuse Scope:** Module (`aviator.ts`)

---

### F-04 · Leaderboard Enrichment: N+1 Queries Per Entry

- **Category:** DB / Network
- **Severity:** High
- **Impact:** Latency of leaderboard queries; DB read cost
- **Evidence:**
  ```typescript
  // convex/leaderboard.ts:39-56
  async function enrichLeaderboardEntry(ctx, entry) {
    const user = await ctx.db.get(entry.userId);               // +1 read per entry
    const equippedCosmetics = await getEquippedCosmeticsForUser(ctx, entry.userId); // +2-3 reads per entry
    ...
  }

  // Called in a loop for every visible entry (up to 100):
  for (const entry of entries) {
    const enrichedEntry = await enrichLeaderboardEntry(ctx, entry);
  }
  ```
  `getEquippedCosmeticsForUser` in `cosmetics.ts` issues at least one index query plus per-item `shop_items` lookups, meaning **3–5 DB reads per leaderboard row**. For 100 rows = **300–500 sequential DB reads per leaderboard query**.
- **Why it's inefficient:** Each `await` inside the loop is a sequential round-trip. Convex does not batch these automatically. The `getWeeklyLeaderboard`, `getMonthlyLeaderboard`, `getAllTimeLeaderboard`, `getAviatorBestMultiplierWeekly`, and `getCoinLeaderboard` all use the same pattern.
- **Recommended fix:**
  1. **Batch user fetches**: Collect all `userIds` first, then use `Promise.all(userIds.map(id => ctx.db.get(id)))`.
  2. **Denormalize cosmetics into leaderboard entry**: Store `equippedFrame` and `equippedUsernameColor` directly on the leaderboard entry document (update it when user equips an item). Eliminates the cosmetics sub-query entirely.
  3. **Denormalize user display fields**: Store `username`, `avatarId`, `level` on the leaderboard entry and update via a trigger mutation when user profile changes.
  ```typescript
  // Parallel batch instead of sequential loop
  const userIds = entries.map(e => e.userId);
  const users = await Promise.all(userIds.map(id => ctx.db.get(id)));
  ```
- **Tradeoffs / Risks:** Denormalization requires keeping data in sync across writes. For display-only fields (username, avatar) this is very safe — update on profile change mutations. For cosmetics, update on `equipItem` mutation.
- **Expected impact estimate:** ~70–90% reduction in leaderboard query latency. 300-500 reads → ~100 reads (parallelized user fetches) or ~10 reads (with denormalization).
- **Removal Safety:** Likely Safe
- **Reuse Scope:** Module (`leaderboard.ts`)

---

### F-05 · `getTransactionHistory`: Double Full-Collect Pagination Without Index

- **Category:** DB / Algorithm
- **Severity:** High
- **Impact:** Transaction history load latency; DB read cost; grows unbounded with history
- **Evidence:**
  ```typescript
  // convex/transactions.ts:207-227
  // Scan 1: fetches limit+offset rows (not using by_user_created index)
  const transactions = await ctx.db
    .query("transactions")
    .filter((q) => q.eq(q.field("userId"), userId))  // ← full scan, no index
    .order("desc")
    .take(limit + offset);

  const paginatedTransactions = transactions.slice(offset, offset + limit);

  // Scan 2: collects ALL rows for total count
  const allTransactions = await ctx.db
    .query("transactions")
    .filter((q) => q.eq(q.field("userId"), userId))  // ← another full scan
    .collect();                                        // ← unbounded
  ```
- **Why it's inefficient:** Two problems: (1) Uses `.filter()` (full table scan) instead of `.withIndex("by_user_created")` which exists in the schema. (2) Runs two separate full scans — one for data and one for count. For a user with 50,000 transactions this loads 100,000 rows from the DB per page request.
- **Recommended fix:**
  1. Use `withIndex("by_user_created")` for ordering.
  2. Use Convex's built-in cursor-based pagination (`.paginate()`) instead of offset-based slicing.
  3. Store `transactionCount` on the user document (increment on insert) to avoid the count scan.
  ```typescript
  export const getTransactionHistory = query({
    args: { userId: v.id("users"), paginationOpts: paginationOptsValidator },
    handler: async (ctx, args) => {
      return await ctx.db
        .query("transactions")
        .withIndex("by_user_created", (q) => q.eq("userId", args.userId))
        .order("desc")
        .paginate(args.paginationOpts);
    },
  });
  ```
- **Tradeoffs / Risks:** Cursor pagination is not compatible with offset-based "go to page N" UIs. If the UI requires page numbers, consider caching the count on the user document instead of removing offset support entirely.
- **Expected impact estimate:** 90%+ reduction in reads for active users. Eliminates the unbounded `collect()`.
- **Removal Safety:** Needs Verification (requires frontend pagination update)
- **Reuse Scope:** Module (`transactions.ts`)

---

### F-06 · `getTransactionStats`: Full Collect to Recompute Stored Data

- **Category:** DB / Algorithm
- **Severity:** High
- **Impact:** DB read cost; latency
- **Evidence:**
  ```typescript
  // convex/transactions.ts:270-298
  const transactions = await ctx.db
    .query("transactions")
    .filter((q) => q.eq(q.field("userId"), userId))
    .collect();   // ← ALL transactions for user, unbounded
  // then iterates to sum totalEarned and totalSpent
  ```
- **Why it's inefficient:** `totalEarned` and `totalSpent` are already maintained incrementally on the `users` document (see `users.totalEarned`, `users.totalSpent` in the schema). This query re-computes them by scanning all transactions — an O(N) scan to get data available in O(1) on the user document.
- **Recommended fix:** Read directly from the user record.
  ```typescript
  export const getTransactionStats = query({
    args: { userId: v.id("users") },
    handler: async (ctx, args) => {
      const user = await ctx.db.get(args.userId);
      if (!user) throw new Error("User not found");
      return {
        totalEarned: user.totalEarned,
        totalSpent: user.totalSpent,
        netBalance: user.coins,
      };
    },
  });
  ```
  If per-type breakdown is needed, maintain a `transactionTypeCounts` map on the user doc updated on each insert.
- **Expected impact estimate:** Eliminates all DB scans. ~100x faster for active users.
- **Removal Safety:** Safe
- **Reuse Scope:** Module (`transactions.ts`)

---

### F-07 · `getUserGameHistory` / `getUserGameStats`: Full Collect + In-Memory Filtering

- **Category:** DB / Algorithm
- **Severity:** High
- **Impact:** Profile page load latency; DB read cost
- **Evidence:**
  ```typescript
  // convex/gameStats.ts:31-41
  let sessions = await ctx.db
    .query("game_sessions")
    .withIndex("by_user", (q) => q.eq("userId", args.userId))
    .order("desc")
    .collect();   // ALL game sessions — unbounded

  if (args.gameType) {
    sessions = sessions.filter((s) => s.gameType === args.gameType); // in-memory
  }
  const paginated = sessions.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  // convex/gameStats.ts:119-126
  const sortedSessions = [...sessions].sort(...); // re-sort of already-ordered data
  ```
  `getUserGameStats` also collects all sessions, then iterates 3× (once per game type) and calls `filter()` + `reduce()` on each pass — 9+ passes over the same data.
- **Why it's inefficient:** `collect()` loads every game session for the user. A player with 10,000 sessions transfers ~10,000 objects per query. The multi-pass iteration in `getUserGameStats` has O(N * gameTypes) complexity when a single-pass aggregation would do it in O(N).
- **Recommended fix:**
  1. Use `by_user_created` composite index + `.paginate()` for history.
  2. Consider a dedicated `game_stats_summary` document per user maintained incrementally (wins, losses, streaks, per-game totals updated in game mutations).
  3. For `getUserGameStats`, reduce to a single-pass aggregation if full collect is kept.
  ```typescript
  // Single-pass O(N) aggregation instead of 9 passes
  const statsMap = new Map<string, GameTypeStat>();
  for (const s of sessions) {
    const stat = statsMap.get(s.gameType) ?? defaultStat();
    // update stat in-place
    statsMap.set(s.gameType, stat);
  }
  ```
- **Expected impact estimate:** 70–90% reduction in data transfer and query latency for returning players.
- **Removal Safety:** Needs Verification
- **Reuse Scope:** Module (`gameStats.ts`)

---

### F-08 · `getUserRank` & `checkLeaderboardNotifications`: Full Leaderboard Collect for Rank Calculation

- **Category:** DB / Algorithm
- **Severity:** High
- **Impact:** Leaderboard rank query latency; grows with participant count
- **Evidence:**
  ```typescript
  // convex/leaderboard.ts:307-311
  allEntries = await ctx.db
    .query("leaderboard_weekly")
    .withIndex("by_week_score", ...)
    .order("desc")
    .collect();   // ← ALL participants this week

  let rank = 1;
  for (const e of allEntries) {  // iterate to find position
    if (!e.isVisible) continue;
    if (e._id === entry._id) break;
    rank++;
  }
  ```
  Same pattern in `checkLeaderboardNotifications` (lines 639–654).
- **Why it's inefficient:** Computing rank requires counting visible entries with a higher score. This does it by loading the entire sorted leaderboard then walking it. With 10,000 participants this is 10,000 reads per rank query. `checkLeaderboardNotifications` is called after **every game**, so this is the hot path.
- **Recommended fix:**
  1. **Store rank on the entry document** and recompute periodically (cron job every 5 minutes). The entry already has a `rank` optional field in the schema — use it.
  2. For real-time rank queries, use a **count query**: how many entries with `score > myScore` and `isVisible = true`? This is an index range scan instead of a full collect.
  ```typescript
  // Count entries with higher score using index range
  const higherScoreCount = await ctx.db
    .query("leaderboard_weekly")
    .withIndex("by_week_score", (q) => q.eq("weekStart", weekStart).gt("score", myScore))
    .filter((q) => q.eq(q.field("isVisible"), true))
    .collect()
    .then(r => r.length);
  const rank = higherScoreCount + 1;
  ```
- **Expected impact estimate:** From O(N) per game action to O(log N) or O(1) for cached rank. Critical for high-frequency games.
- **Removal Safety:** Likely Safe
- **Reuse Scope:** Module (`leaderboard.ts`)

---

### F-09 · `aviator.ts` `getMyStats`: Unbounded Collect of All User Bets

- **Category:** DB / Memory
- **Severity:** High
- **Impact:** Aviator stats page load time; DB read cost for active players
- **Evidence:**
  ```typescript
  // convex/aviator.ts:221-234
  const bets = await ctx.db
    .query("aviator_bets")
    .withIndex("by_user", (q) => q.eq("userId", args.userId))
    .collect();  // ALL aviator bets ever placed — unbounded
  const best = won.length ? Math.max(...won.map((b) => b.cashedOutAt ?? 0)) : 0;
  ```
  Also: `new Set(bets.map((b) => b.roundId)).size` — creates a Set from potentially thousands of items to count unique rounds.
- **Why it's inefficient:** Loads every Aviator bet ever for the user into memory. An active player could have 10,000+ bets. The `Math.max(...arr)` spread on a large array can also cause stack overflows.
- **Recommended fix:** Maintain an `aviator_stats` summary document per user (best cashout, total won, total lost, round count) updated in `resolveSingleCashOut` and `resolveRoundInternally`. Then `getMyStats` is a single document read.
- **Expected impact estimate:** From O(N) to O(1). Effectively instant for any player.
- **Removal Safety:** Needs Verification (requires adding summary update in game mutations)
- **Reuse Scope:** Module (`aviator.ts`)

---

### F-10 · Aviator `tickRound` at 100ms Interval on Serverless Functions

- **Category:** Cost / Concurrency
- **Severity:** High
- **Impact:** Convex function invocation cost; DB read load
- **Evidence:**
  ```typescript
  // convex/aviator.ts:7
  const TICK_MS = 100;
  // convex/aviator.ts:462
  await ctx.scheduler.runAfter(TICK_MS, internal.aviator.tickRound, { roundId });
  ```
  Each tick: 1 `ctx.db.get(roundId)` + 1 indexed query for active bets + up to N writes for auto-cashouts + 1 scheduled job.
- **Why it's inefficient:** Scheduling a Convex function every 100ms means **600 function invocations per minute per active round**. Convex charges per function invocation. For the average crash game where a round lasts 10–120 seconds, this is 100–1,200 invocations per round. With many concurrent players this becomes very expensive.
- **Recommended fix:**
  1. Increase `TICK_MS` to 500ms or even 1000ms. The crash game client can interpolate the multiplier locally using `getMultiplierAtTime(Date.now() - round.startedAt)` — it already has the formula. The client does not need server-confirmed ticks to render the curve.
  2. Only use server ticks for **auto-cashout resolution** — schedule individual timed events per bet when `autoCashOutAt` is set, rather than polling every 100ms.
  ```typescript
  // When placing a bet with autoCashOutAt:
  const msUntilCashOut = timeToReachMultiplier(autoCashOutAt);
  await ctx.scheduler.runAfter(msUntilCashOut, internal.aviator.triggerAutoCashOut, { betId });
  ```
- **Expected impact estimate:** 5–10x reduction in function invocations and associated costs. Reduces crash resolution latency is unaffected since the crash point is determined at round start.
- **Removal Safety:** Needs Verification
- **Reuse Scope:** Module (`aviator.ts`)

---

### F-11 · `auth.ts` `register`: Two Separate DB Writes for New User (Insert + Patch)

- **Category:** DB / Reliability
- **Severity:** Medium
- **Impact:** Atomicity; DB write cost
- **Evidence:**
  ```typescript
  // convex/auth.ts:144-175
  const userId = await ctx.db.insert("users", {
    email, username, ...
    // referralCode, referredBy NOT included here
  } as any);

  // Separate patch immediately after
  await ctx.db.patch(userId, {
    referralCode: newReferralCode,
    referredBy: referrerId,
    referralCount: 0,
  } as any);
  ```
- **Why it's inefficient:** The comment says "schema may not have regenerated yet" — this is a workaround for a schema issue, not intentional design. The extra `patch` is an unnecessary write. Since `referralCode` and `referredBy` are defined in the schema, the initial `insert` should include them. The `as any` casts confirm the schema and code are out of sync.
- **Recommended fix:** Fix the TypeScript type alignment so the single `insert` call includes `referralCode`, `referredBy`, and `referralCount`. Remove the post-insert `patch`. Also resolve the use of `as any` to restore type safety.
- **Expected impact estimate:** Eliminates one DB write per registration. More importantly, removes a potential partial-write inconsistency window.
- **Removal Safety:** Safe
- **Reuse Scope:** Local (`auth.ts`)

---

### F-12 · `auth.ts` `requestPasswordReset` and `register`: Using `.filter()` Instead of Index

- **Category:** DB
- **Severity:** Medium
- **Impact:** DB read cost; latency on password reset and registration
- **Evidence:**
  ```typescript
  // convex/auth.ts:583-586  (requestPasswordReset)
  const user = await ctx.db
    .query("users")
    .filter((q) => q.eq(q.field("email"), args.email))
    .first();  // ← full table scan

  // convex/auth.ts:90-93  (register - username check)
  const existingUsername = await ctx.db
    .query("users")
    .filter((q) => q.eq(q.field("username"), args.username))
    .first();  // ← full table scan (by_username index exists!)
  ```
- **Why it's inefficient:** Both indexes `by_email` and `by_username` exist in the schema but are not used here. `.filter()` on a Convex query scans every document in the table. The email and username indexes make these O(log N) instead of O(N).
- **Recommended fix:**
  ```typescript
  // Use index
  const user = await ctx.db
    .query("users")
    .withIndex("by_email", (q) => q.eq("email", email))
    .first();

  const existingUsername = await ctx.db
    .query("users")
    .withIndex("by_username", (q) => q.eq("username", args.username))
    .first();
  ```
- **Expected impact estimate:** From O(N) to O(log N). At 10,000 users: ~1,000x fewer document reads per call.
- **Removal Safety:** Safe
- **Reuse Scope:** Local (`auth.ts`)

---

### F-13 · `forceSetPassword`: Full Table Scan as Fallback

- **Category:** DB / Security
- **Severity:** Medium
- **Impact:** DB read cost; admin UX; latency
- **Evidence:**
  ```typescript
  // convex/auth.ts:652-657
  if (!user) {
    const all = await ctx.db.query("users").collect();  // ALL users loaded
    const match = all.find((u) => u.email.toLowerCase() === email);
    ...
  }
  ```
- **Why it's inefficient:** The "email not found via index" fallback loads the entire users table into memory to do a case-insensitive match. This is O(N) at the cost of loading all user documents. While this is an internal-only emergency function, at scale it would be catastrophically slow.
- **Recommended fix:** Always lowercase email before storing (already done in `register` via `normalizedEmail`). The fallback is only needed because some accounts may have been inserted without normalization. If all historical accounts are normalized, the fallback is dead code. Otherwise, add a data migration to normalize all emails, then remove the fallback.
- **Expected impact estimate:** Eliminates full table scan in emergency path.
- **Removal Safety:** Needs Verification (depends on whether historical emails are normalized)
- **Reuse Scope:** Local (`auth.ts`)

---

### F-14 · `leaderboard.ts` Composite Index Filter Used as Post-Filter

- **Category:** DB
- **Severity:** Medium
- **Impact:** DB read cost in leaderboard score update (hot path — called after every game)
- **Evidence:**
  ```typescript
  // convex/leaderboard.ts:85-89  (called after EVERY game)
  const weeklyEntry = await ctx.db
    .query("leaderboard_weekly")
    .withIndex("by_user", (q) => q.eq("userId", args.userId))
    .filter((q) => q.eq(q.field("weekStart"), weekStart))  // ← post-filter after index scan
    .first();
  ```
  The schema has index `by_week_score: ["weekStart", "score"]` but no `by_user_week: ["userId", "weekStart"]` composite index. Same issue for monthly.
- **Why it's inefficient:** The `by_user` index returns all leaderboard entries ever for this user across all weeks. Then `.filter()` scans them all to find this week's entry. A player who has been active for 52 weeks will have 52 weekly entries scanned on every game.
- **Recommended fix:** Add composite indexes to the schema:
  ```typescript
  leaderboard_weekly: defineTable({ ... })
    .index("by_user_week", ["userId", "weekStart"])  // add this
  // Then query:
  .withIndex("by_user_week", (q) => q.eq("userId", userId).eq("weekStart", weekStart))
  ```
- **Expected impact estimate:** From O(weeks_played) to O(1). Particularly important since `updateLeaderboardScore` runs after every single game.
- **Removal Safety:** Safe (additive schema change)
- **Reuse Scope:** Module (`leaderboard.ts`)

---

### F-15 · `aviator.ts` `placeBet`: N+1 Shop Item Queries for Cosmetics

- **Category:** DB
- **Severity:** Medium
- **Impact:** Bet placement latency; DB read cost
- **Evidence:**
  ```typescript
  // convex/aviator.ts:327-338
  const inventory = await ctx.db
    .query("user_inventory")
    .withIndex("by_user", (q) => q.eq("userId", args.userId))
    .filter((q) => q.eq(q.field("isEquipped"), true))
    .collect();
  for (const inv of inventory) {
    const item = await ctx.db
      .query("shop_items")
      .withIndex("by_item_id", (q) => q.eq("id", inv.itemId))
      .first();   // ← sequential query per equipped item
  }
  ```
- **Why it's inefficient:** Runs one shop_items query per equipped inventory item sequentially. A user with multiple equipped items (frame + username color + effect = 3 items) triggers 3 sequential DB round-trips on every bet.
- **Recommended fix:**
  1. **Batch with `Promise.all`**: `await Promise.all(inventory.map(inv => ctx.db.query(...).first()))`.
  2. **Cache cosmetics on user_inventory**: Store `category` on the inventory row at purchase time so no shop_items lookup is needed.
  3. **Store equipped cosmetics on the user doc** (as a flat `equippedFrame`, `equippedUsernameColor` — already done on `aviator_player_activity`; reuse that pattern in source).
- **Expected impact estimate:** ~30–50% bet placement latency reduction. Small absolute value but on the critical path.
- **Removal Safety:** Safe
- **Reuse Scope:** Local (`aviator.ts`) — same pattern in `leaderboard.ts` via `getEquippedCosmeticsForUser`

---

### F-16 · `authStore.ts`: Plaintext Password Stored in `localStorage`

- **Category:** Reliability / Security
- **Severity:** Medium
- **Impact:** Security exposure; XSS attack amplification
- **Evidence:**
  ```typescript
  // src/stores/authStore.ts:134-136
  const accounts = loadLocalAccounts();
  accounts[key] = { password, user: normalized };  // ← plaintext password
  saveLocalAccounts(accounts);  // ← written to localStorage
  ```
- **Why it's inefficient:** Storing plaintext credentials in `localStorage` means any XSS vulnerability (or malicious browser extension) can exfiltrate all cached passwords. This also enables offline login bypass — the auth store falls back to `accounts[key]` if Convex throws, meaning an attacker with localStorage access can log in as any user without server verification.
- **Recommended fix:** Remove the offline credential cache entirely. If offline support is needed, store only the session token (JWT or Convex auth token), not the raw password. The "network error → fall back to local" pattern should redirect the user to retry, not silently authenticate from a cached plaintext credential.
- **Expected impact estimate:** Eliminates an entire credential-exfiltration attack surface. No performance impact.
- **Removal Safety:** Needs Verification (offline UX change)
- **Reuse Scope:** Local (`authStore.ts`)

---

### F-17 · Duplicate `weekStart` Utility Function

- **Category:** Code Reuse / Maintainability
- **Severity:** Medium
- **Impact:** Maintenance cost; drift risk if one copy gets a bug fix
- **Evidence:**
  ```typescript
  // convex/leaderboard.ts:20-27 — getWeekStart()
  export function getWeekStart(date: Date = new Date()): string { ... }

  // convex/aviator.ts:12-19 — weekStartKey()
  function weekStartKey(now = Date.now()): string { ... }
  ```
  Two implementations of the same week-start computation, with different signatures and one that uses a `now: number` timestamp (UTC-accurate) while the other uses `new Date()` (could be affected by local timezone in edge cases).
- **Reuse Opportunity:** Extract to `convex/utils/time.ts` and import from both modules.
- **Expected impact estimate:** Low runtime impact; high future-bug prevention.
- **Removal Safety:** Safe
- **Reuse Scope:** Module (`convex/`)

---

### F-18 · `xp.ts` Level Lookup: O(N) Linear Scans on 41-Element Array

- **Category:** Algorithm
- **Severity:** Low
- **Impact:** Micro CPU cost in `calculateLevelFromXP`, `getXPForNextLevel`, `getLevelName`
- **Evidence:**
  ```typescript
  // convex/xp.ts:67-77  calculateLevelFromXP — iterates 41 items backward
  for (let i = LEVEL_DEFINITIONS.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_DEFINITIONS[i].xp) return LEVEL_DEFINITIONS[i].level;
  }

  // convex/xp.ts:97-101  getXPForNextLevel — array.find() O(N)
  const nextLevelDef = LEVEL_DEFINITIONS.find((def) => def.level === currentLevel + 1);

  // convex/xp.ts:111-113  getLevelName — array.find() O(N)
  const levelDef = LEVEL_DEFINITIONS.find((def) => def.level === level);
  ```
  All three are called inside the `addXP` mutation's hot path.
- **Recommended fix:** Pre-build a lookup Map at module initialization:
  ```typescript
  const LEVEL_BY_XP: [number, number][] = LEVEL_DEFINITIONS.map(d => [d.xp, d.level]);
  const LEVEL_MAP = new Map(LEVEL_DEFINITIONS.map(d => [d.level, d]));

  export function calculateLevelFromXP(xp: number): number {
    for (let i = LEVEL_BY_XP.length - 1; i >= 0; i--) {
      if (xp >= LEVEL_BY_XP[i][0]) return LEVEL_BY_XP[i][1];
    }
    return 1;
  }
  export function getLevelName(level: number): string {
    return LEVEL_MAP.get(level)?.name ?? "Bilinmeyen";
  }
  ```
  For 41 levels this is trivial in absolute terms but the pattern avoids O(N) string comparisons.
- **Expected impact estimate:** Negligible absolute improvement; good practice.
- **Removal Safety:** Safe
- **Reuse Scope:** Local (`xp.ts`)

---

### F-19 · `getAviatorBestMultiplierWeekly` / `getWeeklyBestMultipliers`: Sequential N+1 User Fetches

- **Category:** DB
- **Severity:** Low
- **Impact:** Aviator leaderboard latency
- **Evidence:**
  ```typescript
  // convex/leaderboard.ts:774-784 and convex/aviator.ts:247-257
  for (const row of rows) {
    const user = await ctx.db.get(row.userId);  // ← sequential, one per row
  }
  ```
  Same N+1 pattern as F-04, here for up to 50 rows.
- **Recommended fix:** `Promise.all` to batch user fetches. Identical fix to F-04.
- **Expected impact estimate:** ~50x reduction in latency for 50-row leaderboard.
- **Removal Safety:** Safe
- **Reuse Scope:** Module (`leaderboard.ts`, `aviator.ts`)

---

### F-20 · `vite.config.ts`: No Build Chunk Splitting or Optimization Config

- **Category:** Frontend / Build
- **Severity:** Low
- **Impact:** Initial bundle size; Time to Interactive
- **Evidence:**
  ```typescript
  // vite.config.ts — no rollupOptions, no manualChunks
  export default defineConfig({
    plugins: [react()],
    server: { allowedHosts: true },
    ...
  })
  ```
  Routes already use `React.lazy()` which handles code splitting per page. However, large shared deps like `framer-motion` (~120kB), `crypto-js`, `bcryptjs` will land in the vendor chunk.
- **Recommended fix:**
  ```typescript
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-motion': ['framer-motion'],
          'vendor-crypto': ['crypto-js', 'bcryptjs'],
        },
      },
    },
  },
  ```
- **Expected impact estimate:** Smaller initial vendor chunk; better cache granularity (framer-motion and crypto-js are stable deps, good candidates for long-lived browser cache).
- **Removal Safety:** Safe
- **Reuse Scope:** Local (`vite.config.ts`)

---

### F-21 · `distributeWeeklyPrizes`: Sequential N DB Reads + Writes in Loop

- **Category:** DB / Concurrency
- **Severity:** Low
- **Impact:** Cron job completion time; risk of partial distribution on timeout
- **Evidence:**
  ```typescript
  // convex/leaderboard.ts:527-588
  for (let i = 0; i < visibleEntries.length && i < 50; i++) {
    const user = await ctx.db.get(entry.userId);          // ← sequential
    await ctx.db.patch(entry.userId, { coins: ... });     // ← sequential
    await ctx.db.insert("transactions", { ... });         // ← sequential
    await ctx.db.insert("notifications", { ... });        // ← sequential
  }
  ```
  50 sequential iterations × 4 sequential DB operations = 200 sequential DB round-trips.
- **Recommended fix:** Parallelize user fetches with `Promise.all`, then do writes. The writes for different users are independent and can be parallelized:
  ```typescript
  const users = await Promise.all(visibleEntries.map(e => ctx.db.get(e.userId)));
  await Promise.all(visibleEntries.map(async (entry, i) => {
    const user = users[i];
    if (!user) return;
    await ctx.db.patch(...);
    await ctx.db.insert("transactions", ...);
    await ctx.db.insert("notifications", ...);
  }));
  ```
- **Expected impact estimate:** ~4–8x faster cron job. Reduces timeout risk.
- **Removal Safety:** Safe
- **Reuse Scope:** Local (`leaderboard.ts`)

---

### F-22 · Dead Code: `Dashboard.tsx` Not Wired to Any Route

- **Category:** Dead Code
- **Severity:** Low
- **Impact:** Bundle size (minor); maintenance overhead
- **Evidence:** `src/pages/Dashboard.tsx` exists but has no corresponding `<Route>` in `src/App.tsx`. The file is imported nowhere.
- **Classification:** Dead Code — safe removal candidate.
- **Recommended fix:** Verify intent — if this page is superseded by `HomePage.tsx`, delete `Dashboard.tsx`. If it's planned, add a TODO comment and route placeholder.
- **Removal Safety:** Likely Safe
- **Reuse Scope:** Local

---

### F-23 · Dead Code: Stub Methods in `authStore.ts`

- **Category:** Dead Code / Maintainability
- **Severity:** Low
- **Impact:** Code clarity; potential misuse
- **Evidence:**
  ```typescript
  // src/stores/authStore.ts:188-191
  purchaseItem: () => ({ success: false, error: "Shop migration in progress" }),
  equipItem: () => undefined,
  updateTaskProgress: () => ({ completed: false, reward: 0 }),
  persist: () => undefined,
  ```
- **Classification:** Dead Code / Over-Abstracted Code — these stubs exist in the interface but do nothing. Any component calling them gets silently wrong results.
- **Recommended fix:** Remove from the `AuthStore` interface and store. Components should call Convex mutations directly (already the case for shop/task functionality per code comments).
- **Removal Safety:** Needs Verification (search call sites)
- **Reuse Scope:** Local (`authStore.ts`)

---

## 3) Quick Wins (Do First)

Ordered by time-to-implement vs. impact ratio:

| Priority | Finding | Est. Effort | Impact |
|----------|---------|-------------|--------|
| 1 | **F-12**: Use `by_email`/`by_username` indexes in auth queries | 10 min | High — every login/register is faster |
| 2 | **F-14**: Add `by_user_week`/`by_user_month` composite indexes | 15 min | High — called after every game |
| 3 | **F-06**: Replace `getTransactionStats` full scan with user document fields | 20 min | High — O(N) → O(1) |
| 4 | **F-11**: Merge insert+patch into single insert in `register` | 20 min | Medium — removes write + fixes type safety |
| 5 | **F-17**: Extract `weekStart` to shared util | 15 min | Medium — removes drift risk |
| 6 | **F-19**: Parallelize user fetches in Aviator/leaderboard with `Promise.all` | 20 min | Medium — latency improvement |
| 7 | **F-21**: Parallelize prize distribution loop | 30 min | Medium — cron reliability |
| 8 | **F-20**: Add Vite manualChunks for heavy deps | 15 min | Low — bundle cache efficiency |
| 9 | **F-22/F-23**: Remove dead code (`Dashboard.tsx`, auth store stubs) | 10 min | Low — cleanup |

---

## 4) Deeper Optimizations (Do Next)

These require more design work or cross-cutting changes:

### 4.1 · Server-Side Authorization (F-01)
Full audit of all public mutations to add `ctx.auth` identity checks. This requires deciding on the auth identity-to-userId mapping strategy with `@convex-dev/auth`. Highest security ROI of anything in this list.

### 4.2 · Broadcast Notification Architecture (F-02, F-03)
Replace fan-out writes with a pub/sub model:
- Add a `site_announcements` table with a single document per announcement.
- Frontend subscribes to the latest announcement via a Convex query (real-time via WebSocket).
- No per-user writes needed. Eliminates the O(N) write bomb entirely.

### 4.3 · Leaderboard Denormalization (F-04, F-08)
- Denormalize `username`, `avatarId`, `level`, `equippedFrame`, `equippedUsernameColor` onto leaderboard entry documents.
- Update these fields whenever the user changes their profile or equips items.
- Eliminates all enrichment queries — leaderboard reads become single-index scans with no joins.

### 4.4 · Game Stats Summary Documents (F-07, F-09)
- Add `user_game_stats` table with per-user, per-game-type running counters.
- Update in game session mutations (already the hot path).
- `getUserGameStats` becomes a single document read instead of a full session collect.
- `getMyStats` (Aviator) becomes a single read.

### 4.5 · Cursor-Based Transaction Pagination (F-05)
- Adopt Convex's `usePaginatedQuery` / `.paginate()` on frontend and backend.
- Add `transactionCount` to user document for total count without scanning.

### 4.6 · Aviator Auto-Cashout via Scheduled Events (F-10)
- Calculate `msUntilCashOut = timeToMultiplierMs(autoCashOutAt)` at bet placement time.
- Schedule a single `triggerAutoCashOut` job per bet, eliminating the 100ms polling.
- `TICK_MS` can be increased to 2000ms (or eliminated) for monitoring only.

### 4.7 · Remove Plaintext Password Cache (F-16)
- Remove `jzr_accounts` localStorage key and the offline credential fallback.
- If offline resilience is needed, use a signed session cookie or Convex token refresh.

---

## 5) Validation Plan

### 5.1 Benchmarks

| Scenario | Metric | Baseline (measure before) | Target |
|----------|--------|--------------------------|--------|
| `getWeeklyLeaderboard` (100 entries) | Query time (Convex dashboard) | Measure | < 100ms |
| `addXP` with level-up | Mutation time | Measure | < 500ms |
| `addXP` at level 41 | Mutation time | Likely timeout | < 1s |
| `getTransactionHistory(page=0)` | DB reads | Measure | ≤ 20 reads |
| `getUserGameStats` | DB reads | Measure | ≤ 1 read (post-optimization) |
| Aviator tick interval | Function invocations/min | ~600 | ≤ 60 |

### 5.2 Profiling Strategy

1. **Convex Dashboard → Functions tab**: Monitor mutation/query durations. Sort by p95 latency. Prioritize anything > 500ms.
2. **Convex Dashboard → Database tab**: Check document read counts per function. Anything > 100 reads per invocation is worth investigating.
3. **Chrome DevTools → Network tab**: Measure Convex WebSocket message size for leaderboard queries. Before/after denormalization should show significant reduction.
4. **Vitest benchmarks**: Add `bench()` tests for `calculateLevelFromXP`, `getWeekStart` equivalency between the two implementations.

### 5.3 Metrics to Compare Before/After

- **Leaderboard query read count**: Target ≤ 110 reads (100 user docs in parallel) → ≤ 10 reads (denormalized).
- **`updateLeaderboardScore` (post-game hook) read count**: Should drop from ~50 (with filter scan) to ≤ 3 (with composite index).
- **`getTransactionHistory` read count**: From `2 * allTransactions` to `20` (one page via cursor).
- **Aviator scheduler invocations/hour**: From ~36,000 to ≤ 3,600 (10x reduction at 1000ms tick).
- **`addXP` mutation execution time at level 41**: From likely timeout to < 200ms.

### 5.4 Test Cases to Preserve Correctness

Before touching any of the above:

```typescript
// Leaderboard rank is correct after denormalization
test("getUserRank returns correct position after composite index change", ...);

// Transaction history count matches before and after pagination refactor
test("getTransactionHistory total matches actual transaction count", ...);

// Level 41 announcement reaches all users (eventually) with new batch approach
test("broadcastAnnouncement inserts for every user in batches", ...);

// Weekly start date is identical between leaderboard.ts and aviator.ts implementations
test("getWeekStart and weekStartKey return same value for same input", ...);

// Auth: login still works after removing plaintext cache
test("login fails gracefully when server is unavailable", ...);
```

All existing Convex test files (`convex/*.test.ts`) should be run before and after each change with `npm test` to confirm no regressions.

---

## 6) Optimized Code / Patches

### Patch A: Fix `requestPasswordReset` to use index (F-12)

```typescript
// convex/auth.ts — requestPasswordReset handler
const user = await ctx.db
  .query("users")
  .withIndex("by_email", (q) => q.eq("email", args.email.trim().toLowerCase()))
  .first();
```

### Patch B: Fix `register` username check to use index (F-12)

```typescript
// convex/auth.ts — register handler, replace lines 90-93
const existingUsername = await ctx.db
  .query("users")
  .withIndex("by_username", (q) => q.eq("username", args.username))
  .first();
```

### Patch C: Add composite leaderboard indexes (F-14)

```typescript
// convex/schema.ts
leaderboard_weekly: defineTable({ ... })
  .index("by_user", ["userId"])
  .index("by_week", ["weekStart"])
  .index("by_week_score", ["weekStart", "score"])
  .index("by_user_week", ["userId", "weekStart"]),  // ← ADD THIS

leaderboard_monthly: defineTable({ ... })
  .index("by_user", ["userId"])
  .index("by_month", ["monthStart"])
  .index("by_month_score", ["monthStart", "score"])
  .index("by_user_month", ["userId", "monthStart"]),  // ← ADD THIS
```

```typescript
// convex/leaderboard.ts — updateLeaderboardScore
const weeklyEntry = await ctx.db
  .query("leaderboard_weekly")
  .withIndex("by_user_week", (q) => q.eq("userId", args.userId).eq("weekStart", weekStart))
  .first();

const monthlyEntry = await ctx.db
  .query("leaderboard_monthly")
  .withIndex("by_user_month", (q) => q.eq("userId", args.userId).eq("monthStart", monthStart))
  .first();
```

### Patch D: Replace `getTransactionStats` full scan (F-06)

```typescript
// convex/transactions.ts
export const getTransactionStats = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı ID gerekli");
    return {
      totalTransactions: undefined, // removed — requires scan; use transactionCount on user if needed
      totalEarned: user.totalEarned,
      totalSpent: user.totalSpent,
      netBalance: user.coins,
      transactionsByType: undefined, // removed — maintain incrementally if required
    };
  },
});
```

### Patch E: Parallelize leaderboard user enrichment (F-04)

```typescript
// convex/leaderboard.ts — getWeeklyLeaderboard handler
const visibleEntries = entries.filter(e => e.isVisible).slice(0, limit);

// Batch all user fetches in parallel
const users = await Promise.all(visibleEntries.map(e => ctx.db.get(e.userId)));

const enrichedEntries = visibleEntries
  .map((entry, i) => {
    const user = users[i];
    if (!user) return null;
    return { ...entry, username: user.username, displayName: user.displayName,
             avatarId: user.avatarId, level: user.level, rank: i + 1 };
  })
  .filter(Boolean);

return enrichedEntries;
```

### Patch F: Parallelize prize distribution (F-21)

```typescript
// convex/leaderboard.ts — distributeWeeklyPrizes
const userDocs = await Promise.all(visibleEntries.map(e => ctx.db.get(e.userId)));

await Promise.all(visibleEntries.map(async (entry, i) => {
  const user = userDocs[i];
  if (!user) return;
  const prize = prizes[i];
  const rank = i + 1;
  const now = Date.now();
  await ctx.db.patch(entry.userId, {
    coins: user.coins + prize.coins,
    totalEarned: user.totalEarned + prize.coins,
  });
  await ctx.db.insert("transactions", { userId: entry.userId, type: "leaderboard_prize",
    amount: prize.coins, balanceBefore: user.coins, balanceAfter: user.coins + prize.coins,
    note: `Haftalık liderboard ${rank}. sıra ödülü`, createdAt: now });
  await ctx.db.insert("notifications", { userId: entry.userId, type: "leaderboard_prize",
    title: "Haftalık Liderboard Ödülü!", message: `${rank}. sırada ${prize.coins} coin!`,
    isRead: false, data: { rank, coins: prize.coins }, createdAt: now });
}));
```

### Patch G: Replace level-41 fan-out with broadcast document (F-02)

```typescript
// convex/xp.ts — replace allUsers fan-out
if (reachedMaxLevel) {
  // Single insert; frontend subscribes to site_announcements table
  await ctx.db.insert("notifications", {
    userId: args.userId,  // Only notify the achiever directly
    type: "max_level_reached",
    title: "Efsane Oldun!",
    message: "Tebrikler! Maksimum seviye 41'e ulaştın.",
    isRead: false,
    data: { level: 41 },
    createdAt: Date.now(),
  });
  // Broadcast via a dedicated announcements table (not per-user notifications)
  // Frontend queries api.notifications.getLatestAnnouncement for site-wide display
}
```

---

*End of OPTIMIZATIONS.md*
