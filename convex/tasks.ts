import { v } from "convex/values";
import { mutation, query, MutationCtx } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// ============================================================================
// Task Reward Constants
// Requirements: 18.3, 18.4, 18.5, 18.6, 18.11
// ============================================================================

export const TASK_REWARDS = {
  easy: { coins: 150, xp: 100 },
  medium: { coins: 300, xp: 100 },
  hard: { coins: 600, xp: 100 },
  weekly: { coins: 0, xp: 300 }, // Weekly tasks award XP only (coins vary per task)
} as const;

// ============================================================================
// Default Task Templates
// Pre-seeded task templates for daily/weekly assignment
// Requirements: 18.1, 18.3-18.7
// ============================================================================

export const DEFAULT_TASK_TEMPLATES = [
  // ── EASY DAILY TASKS ──────────────────────────────────────────────────────
  {
    title: "Blackjack Oyna",
    description: "Blackjack'te 2 el oyna",
    type: "daily" as const,
    difficulty: "easy" as const,
    gameType: "blackjack",
    condition: "play_blackjack_2",
    targetCount: 2,
    reward: TASK_REWARDS.easy.coins,
    isActive: true,
  },
  {
    title: "Penaltı At",
    description: "Penaltı oyununda 2 tur oyna",
    type: "daily" as const,
    difficulty: "easy" as const,
    gameType: "penalty",
    condition: "play_penalty_2",
    targetCount: 2,
    reward: TASK_REWARDS.easy.coins,
    isActive: true,
  },
  {
    title: "At Yarışı Bahis",
    description: "At yarışında 2 yarışa katıl",
    type: "daily" as const,
    difficulty: "easy" as const,
    gameType: "horse_racing",
    condition: "play_horse_racing_2",
    targetCount: 2,
    reward: TASK_REWARDS.easy.coins,
    isActive: true,
  },
  {
    title: "Rulet Çevir",
    description: "Rulette 3 tur oyna",
    type: "daily" as const,
    difficulty: "easy" as const,
    gameType: "roulette",
    condition: "play_roulette_3",
    targetCount: 3,
    reward: TASK_REWARDS.easy.coins,
    isActive: true,
  },
  {
    title: "Aviator Uç",
    description: "Aviator'da 3 tur oyna",
    type: "daily" as const,
    difficulty: "easy" as const,
    gameType: "aviator",
    condition: "play_aviator_3",
    targetCount: 3,
    reward: TASK_REWARDS.easy.coins,
    isActive: true,
  },

  // ── MEDIUM DAILY TASKS ────────────────────────────────────────────────────
  {
    title: "Blackjack Kazanç",
    description: "Blackjack'te 2 el kazan",
    type: "daily" as const,
    difficulty: "medium" as const,
    gameType: "blackjack",
    condition: "win_blackjack_2",
    targetCount: 2,
    reward: TASK_REWARDS.medium.coins,
    isActive: true,
  },
  {
    title: "Penaltı Gol",
    description: "Penaltı oyununda 3 gol at",
    type: "daily" as const,
    difficulty: "medium" as const,
    gameType: "penalty",
    condition: "score_penalty_3",
    targetCount: 3,
    reward: TASK_REWARDS.medium.coins,
    isActive: true,
  },
  {
    title: "At Yarışı Galibi",
    description: "At yarışında 2 yarışı kazan",
    type: "daily" as const,
    difficulty: "medium" as const,
    gameType: "horse_racing",
    condition: "win_horse_racing_2",
    targetCount: 2,
    reward: TASK_REWARDS.medium.coins,
    isActive: true,
  },
  {
    title: "Rulet Kazanç",
    description: "Rulette 3 tur kazan",
    type: "daily" as const,
    difficulty: "medium" as const,
    gameType: "roulette",
    condition: "win_roulette_3",
    targetCount: 3,
    reward: TASK_REWARDS.medium.coins,
    isActive: true,
  },
  {
    title: "Aviator Kâr",
    description: "Aviator'da 3 turda kârlı çıkıl",
    type: "daily" as const,
    difficulty: "medium" as const,
    gameType: "aviator",
    condition: "win_aviator_3",
    targetCount: 3,
    reward: TASK_REWARDS.medium.coins,
    isActive: true,
  },

  // ── HARD DAILY TASKS ──────────────────────────────────────────────────────
  {
    title: "Büyük Kazanç",
    description: "Herhangi bir oyunda 1,000 coin kazan",
    type: "daily" as const,
    difficulty: "hard" as const,
    gameType: undefined,
    condition: "earn_coins_1000",
    targetCount: 1000,
    reward: TASK_REWARDS.hard.coins,
    isActive: true,
  },
  {
    title: "Blackjack Ustası",
    description: "Blackjack'te 5 el kazan",
    type: "daily" as const,
    difficulty: "hard" as const,
    gameType: "blackjack",
    condition: "win_blackjack_5",
    targetCount: 5,
    reward: TASK_REWARDS.hard.coins,
    isActive: true,
  },
  {
    title: "Penaltı Efsanesi",
    description: "Penaltı oyununda 5 gol at",
    type: "daily" as const,
    difficulty: "hard" as const,
    gameType: "penalty",
    condition: "score_penalty_5",
    targetCount: 5,
    reward: TASK_REWARDS.hard.coins,
    isActive: true,
  },
  {
    title: "At Yarışı Şampiyonu",
    description: "At yarışında 3 yarışı arka arkaya kazan",
    type: "daily" as const,
    difficulty: "hard" as const,
    gameType: "horse_racing",
    condition: "win_horse_racing_3",
    targetCount: 3,
    reward: TASK_REWARDS.hard.coins,
    isActive: true,
  },
  {
    title: "Rulet Ustası",
    description: "Rulette 5 tur kazan",
    type: "daily" as const,
    difficulty: "hard" as const,
    gameType: "roulette",
    condition: "win_roulette_5",
    targetCount: 5,
    reward: TASK_REWARDS.hard.coins,
    isActive: true,
  },
  {
    title: "Aviator Ustası",
    description: "Aviator'da 5 tur kârlı çıkıl",
    type: "daily" as const,
    difficulty: "hard" as const,
    gameType: "aviator",
    condition: "win_aviator_5",
    targetCount: 5,
    reward: TASK_REWARDS.hard.coins,
    isActive: true,
  },

  // ── WEEKLY TASKS ──────────────────────────────────────────────────────────
  {
    title: "Haftalık Blackjack Maratonu",
    description: "Bu hafta blackjack'te 30 el oyna",
    type: "weekly" as const,
    difficulty: "hard" as const,
    gameType: "blackjack",
    condition: "play_blackjack_30",
    targetCount: 30,
    reward: 1000,
    isActive: true,
  },
  {
    title: "Haftalık Penaltı Şampiyonu",
    description: "Bu hafta penaltı oyununda 20 gol at",
    type: "weekly" as const,
    difficulty: "hard" as const,
    gameType: "penalty",
    condition: "score_penalty_20",
    targetCount: 20,
    reward: 1000,
    isActive: true,
  },
  {
    title: "Haftalık At Yarışı Kupası",
    description: "Bu hafta at yarışında 15 yarışı kazan",
    type: "weekly" as const,
    difficulty: "hard" as const,
    gameType: "horse_racing",
    condition: "win_horse_racing_15",
    targetCount: 15,
    reward: 1000,
    isActive: true,
  },
  {
    title: "Haftalık Rulet Şansı",
    description: "Bu hafta rulette 25 tur oyna",
    type: "weekly" as const,
    difficulty: "hard" as const,
    gameType: "roulette",
    condition: "play_roulette_25",
    targetCount: 25,
    reward: 1000,
    isActive: true,
  },
  {
    title: "Haftalık Aviator Pilotu",
    description: "Bu hafta Aviator'da 20 tur kazan",
    type: "weekly" as const,
    difficulty: "hard" as const,
    gameType: "aviator",
    condition: "win_aviator_20",
    targetCount: 20,
    reward: 1000,
    isActive: true,
  },
] as const;

// ============================================================================
// Helper: Get today's date string
// ============================================================================

function getTodayString(): string {
  const today = new Date();
  return today.toISOString().split("T")[0]; // "YYYY-MM-DD"
}

// ============================================================================
// Helper: Get current week's Monday date string
// ============================================================================

function getCurrentWeekMonday(): string {
  const today = new Date();
  const day = today.getUTCDay(); // 0 = Sunday, 1 = Monday, ...
  const diff = today.getUTCDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
  const monday = new Date(today);
  monday.setUTCDate(diff);
  return monday.toISOString().split("T")[0];
}

function getTemplateKey(template: {
  type: "daily" | "weekly";
  difficulty: "easy" | "medium" | "hard";
  condition: string;
}): string {
  return `${template.type}:${template.difficulty}:${template.condition}`;
}

async function ensureDefaultTaskTemplates(ctx: MutationCtx) {
  const existingTasks = await ctx.db.query("tasks").collect();
  const existingKeys = new Set(
    existingTasks.map((task) =>
      getTemplateKey({
        type: task.type,
        difficulty: task.difficulty,
        condition: task.condition,
      }),
    ),
  );

  let insertedCount = 0;

  for (const template of DEFAULT_TASK_TEMPLATES) {
    const key = getTemplateKey(template);
    if (existingKeys.has(key)) {
      continue;
    }

    await ctx.db.insert("tasks", {
      title: template.title,
      description: template.description,
      type: template.type,
      difficulty: template.difficulty,
      gameType: template.gameType as string | undefined,
      condition: template.condition,
      targetCount: template.targetCount,
      reward: template.reward,
      isActive: template.isActive,
    });
    existingKeys.add(key);
    insertedCount += 1;
  }

  return { insertedCount };
}

async function assignDailyTasksInternal(ctx: MutationCtx, userId: Id<"users">) {
  const today = getTodayString();

  const allTodayTasks = await ctx.db
    .query("user_tasks")
    .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("assignedDate", today))
    .collect();

  const existingDailyTasks = (
    await Promise.all(
      allTodayTasks.map(async (userTask) => {
        const task = await ctx.db.get(userTask.taskId);
        if (!task || task.type !== "daily") {
          return null;
        }
        return { userTask, task };
      }),
    )
  ).filter(Boolean) as Array<{
    userTask: (typeof allTodayTasks)[number];
    task: {
      _id: Id<"tasks">;
      difficulty: "easy" | "medium" | "hard";
    };
  }>;

  if (existingDailyTasks.length >= 3) {
    return { message: "Günlük görevler zaten atanmış", alreadyAssigned: true, assignedTaskIds: [] };
  }

  const assignedDifficulties = new Set(existingDailyTasks.map(({ task }) => task.difficulty));
  const assignedTaskIds = existingDailyTasks.map(({ userTask }) => userTask._id);
  const selectedTasks: Array<{
    _id: Id<"tasks">;
    title: string;
    description: string;
    type: "daily" | "weekly";
    difficulty: "easy" | "medium" | "hard";
    gameType?: string;
    condition: string;
    targetCount: number;
    reward: number;
    isActive: boolean;
  }> = [];

  for (const difficulty of ["easy", "medium", "hard"] as const) {
    if (assignedDifficulties.has(difficulty)) {
      continue;
    }

    const pool = await ctx.db
      .query("tasks")
      .withIndex("by_type", (q) => q.eq("type", "daily"))
      .filter((q) =>
        q.and(q.eq(q.field("difficulty"), difficulty), q.eq(q.field("isActive"), true)),
      )
      .collect();

    if (pool.length === 0) {
      throw new Error(`"${difficulty}" zorluk için günlük görev şablonu bulunamadı`);
    }

    const selected = pool[Math.floor(Math.random() * pool.length)];
    const userTaskId = await ctx.db.insert("user_tasks", {
      userId,
      taskId: selected._id,
      progress: 0,
      completed: false,
      assignedDate: today,
    });

    assignedTaskIds.push(userTaskId);
    selectedTasks.push(selected);
  }

  return {
    message: assignedTaskIds.length > existingDailyTasks.length ? "Günlük görevler atandı" : "Günlük görevler zaten atanmış",
    alreadyAssigned: selectedTasks.length === 0,
    assignedTaskIds,
    tasks: selectedTasks,
  };
}

async function assignWeeklyTaskInternal(ctx: MutationCtx, userId: Id<"users">) {
  const weekStart = getCurrentWeekMonday();

  const existingWeeklyTasks = await ctx.db
    .query("user_tasks")
    .withIndex("by_user_date", (q) => q.eq("userId", userId).eq("assignedDate", weekStart))
    .collect();

  for (const userTask of existingWeeklyTasks) {
    const task = await ctx.db.get(userTask.taskId);
    if (task && task.type === "weekly") {
      return { message: "Haftalık görev zaten atanmış", alreadyAssigned: true };
    }
  }

  const weeklyTasks = await ctx.db
    .query("tasks")
    .withIndex("by_type", (q) => q.eq("type", "weekly"))
    .filter((q) => q.eq(q.field("isActive"), true))
    .collect();

  if (weeklyTasks.length === 0) {
    throw new Error("Haftalık görev şablonu bulunamadı");
  }

  const selectedTask = weeklyTasks[Math.floor(Math.random() * weeklyTasks.length)];
  const userTaskId = await ctx.db.insert("user_tasks", {
    userId,
    taskId: selectedTask._id,
    progress: 0,
    completed: false,
    assignedDate: weekStart,
  });

  return {
    message: "Haftalık görev atandı",
    alreadyAssigned: false,
    userTaskId,
    task: selectedTask,
  };
}

// ============================================================================
// createTaskTemplate - Admin mutation
// Requirements: 18.14
// ============================================================================

export const createTaskTemplate = mutation({
  args: {
    adminId: v.id("users"),
    title: v.string(),
    description: v.string(),
    type: v.union(v.literal("daily"), v.literal("weekly")),
    difficulty: v.union(v.literal("easy"), v.literal("medium"), v.literal("hard")),
    gameType: v.optional(v.string()),
    condition: v.string(),
    targetCount: v.number(),
    reward: v.number(),
  },
  handler: async (ctx, args) => {
    // Verify admin role
    const admin = await ctx.db.get(args.adminId);
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    const taskId = await ctx.db.insert("tasks", {
      title: args.title,
      description: args.description,
      type: args.type,
      difficulty: args.difficulty,
      gameType: args.gameType,
      condition: args.condition,
      targetCount: args.targetCount,
      reward: args.reward,
      isActive: true,
    });

    return { taskId, message: "Görev şablonu oluşturuldu" };
  },
});

// ============================================================================
// assignDailyTasks - Assign 3 daily tasks to a user (1 easy, 1 medium, 1 hard)
// Called at midnight or on first login of the day
// Requirements: 18.1, 18.2, 18.3, 18.4, 18.5, 18.6, 18.15
// ============================================================================

export const assignDailyTasks = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    await ensureDefaultTaskTemplates(ctx);
    return assignDailyTasksInternal(ctx, args.userId);
  },
});

// ============================================================================
// assignWeeklyTask - Assign 1 weekly task to a user
// Called on Monday or on first login of the week
// Requirements: 18.9, 18.10
// ============================================================================

export const assignWeeklyTask = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    await ensureDefaultTaskTemplates(ctx);
    return assignWeeklyTaskInternal(ctx, args.userId);
  },
});

export const ensureCurrentTasks = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const { insertedCount } = await ensureDefaultTaskTemplates(ctx);
    const daily = await assignDailyTasksInternal(ctx, args.userId);
    const weekly = await assignWeeklyTaskInternal(ctx, args.userId);

    return {
      insertedTemplateCount: insertedCount,
      daily,
      weekly,
    };
  },
});

// ============================================================================
// completeTask - Mark task as complete, award coins and XP
// Requirements: 18.7, 18.8, 18.11, 18.13
// ============================================================================

export const completeTask = mutation({
  args: {
    userId: v.id("users"),
    userTaskId: v.id("user_tasks"),
  },
  handler: async (ctx, args) => {
    const userTask = await ctx.db.get(args.userTaskId);
    if (!userTask) throw new Error("Görev bulunamadı");
    if (userTask.userId !== args.userId) throw new Error("Bu görev size ait değil");
    if (userTask.completed) throw new Error("Bu görev zaten tamamlandı");

    const task = await ctx.db.get(userTask.taskId);
    if (!task) throw new Error("Görev şablonu bulunamadı");

    // Verify progress meets target
    if (userTask.progress < task.targetCount) {
      throw new Error(
        `Görev henüz tamamlanmadı. İlerleme: ${userTask.progress}/${task.targetCount}`
      );
    }

    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("Kullanıcı bulunamadı");

    const now = Date.now();
    const coinReward = task.reward;
    const xpReward = task.type === "weekly" ? TASK_REWARDS.weekly.xp : TASK_REWARDS[task.difficulty].xp;

    // Mark task as completed
    await ctx.db.patch(args.userTaskId, {
      completed: true,
      completedAt: now,
    });

    // Award coins atomically
    const balanceBefore = user.coins;
    const balanceAfter = balanceBefore + coinReward;

    await ctx.db.patch(args.userId, {
      coins: balanceAfter,
      totalEarned: user.totalEarned + coinReward,
      xp: user.xp + xpReward,
    });

    // Create transaction record
    await ctx.db.insert("transactions", {
      userId: args.userId,
      type: "task_reward",
      amount: coinReward,
      balanceBefore,
      balanceAfter,
      note: `Görev tamamlandı: ${task.title}`,
      createdAt: now,
    });

    // Send task completion notification (Requirement 18.13)
    await ctx.db.insert("notifications", {
      userId: args.userId,
      type: "task_completed",
      title: "Görev Tamamlandı!",
      message: `"${task.title}" görevini tamamladın! ${coinReward} coin ve ${xpReward} XP kazandın.`,
      isRead: false,
      data: {
        taskId: task._id,
        taskTitle: task.title,
        coinsEarned: coinReward,
        xpEarned: xpReward,
        difficulty: task.difficulty,
        type: task.type,
      },
      createdAt: now,
    });

    return {
      message: `Görev tamamlandı! ${coinReward} coin ve ${xpReward} XP kazandın.`,
      coinsEarned: coinReward,
      xpEarned: xpReward,
      newBalance: balanceAfter,
    };
  },
});

// ============================================================================
// updateTaskProgress - Update progress for a user task (realtime tracking)
// Requirements: 18.7, 18.13
// ============================================================================

export const updateTaskProgress = mutation({
  args: {
    userId: v.id("users"),
    condition: v.string(),
    increment: v.optional(v.number()),
    absoluteValue: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const today = getTodayString();
    const weekStart = getCurrentWeekMonday();

    // Get all active user tasks (today's daily + this week's weekly)
    const todayTasks = await ctx.db
      .query("user_tasks")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("assignedDate", today)
      )
      .filter((q) => q.eq(q.field("completed"), false))
      .collect();

    const weeklyTasks = await ctx.db
      .query("user_tasks")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("assignedDate", weekStart)
      )
      .filter((q) => q.eq(q.field("completed"), false))
      .collect();

    const activeTasks = [...todayTasks, ...weeklyTasks];
    const completedTaskIds: Id<"user_tasks">[] = [];
    const completedTasks: Array<{
      userTaskId: Id<"user_tasks">;
      taskId: Id<"tasks">;
      title: string;
      type: "daily" | "weekly";
      difficulty: "easy" | "medium" | "hard";
      coinsEarned: number;
      xpEarned: number;
    }> = [];

    for (const userTask of activeTasks) {
      const task = await ctx.db.get(userTask.taskId);
      if (!task || task.condition !== args.condition) continue;

      // Calculate new progress
      let newProgress: number;
      if (args.absoluteValue !== undefined) {
        newProgress = Math.max(userTask.progress, args.absoluteValue);
      } else {
        newProgress = userTask.progress + (args.increment ?? 1);
      }

      newProgress = Math.min(newProgress, task.targetCount);

      await ctx.db.patch(userTask._id, { progress: newProgress });

      // Auto-complete if target reached
      if (newProgress >= task.targetCount && !userTask.completed) {
        const user = await ctx.db.get(args.userId);
        if (!user) continue;

        const now = Date.now();
        const coinReward = task.reward;
        const xpReward =
          task.type === "weekly" ? TASK_REWARDS.weekly.xp : TASK_REWARDS[task.difficulty].xp;

        await ctx.db.patch(userTask._id, { completed: true, completedAt: now });

        const balanceBefore = user.coins;
        const balanceAfter = balanceBefore + coinReward;

        await ctx.db.patch(args.userId, {
          coins: balanceAfter,
          totalEarned: user.totalEarned + coinReward,
          xp: user.xp + xpReward,
        });

        await ctx.db.insert("transactions", {
          userId: args.userId,
          type: "task_reward",
          amount: coinReward,
          balanceBefore,
          balanceAfter,
          note: `Görev tamamlandı: ${task.title}`,
          createdAt: now,
        });

        await ctx.db.insert("notifications", {
          userId: args.userId,
          type: "task_completed",
          title: "Görev Tamamlandı!",
          message: `"${task.title}" görevini tamamladın! ${coinReward} coin ve ${xpReward} XP kazandın.`,
          isRead: false,
          data: {
            taskId: task._id,
            taskTitle: task.title,
            coinsEarned: coinReward,
            xpEarned: xpReward,
            difficulty: task.difficulty,
            type: task.type,
          },
          createdAt: now,
        });

        completedTaskIds.push(userTask._id);
        completedTasks.push({
          userTaskId: userTask._id,
          taskId: task._id,
          title: task.title,
          type: task.type,
          difficulty: task.difficulty,
          coinsEarned: coinReward,
          xpEarned: xpReward,
        });
      }
    }

    return { completedTaskIds, completedTasks };
  },
});

// ============================================================================
// getUserTasks - Get all tasks for a user (today's daily + this week's weekly)
// Requirements: 18.12
// ============================================================================

export const getUserTasks = query({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const today = getTodayString();
    const weekStart = getCurrentWeekMonday();

    // Get today's daily tasks
    const dailyUserTasks = await ctx.db
      .query("user_tasks")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("assignedDate", today)
      )
      .collect();

    // Get this week's weekly tasks
    const weeklyUserTasks = await ctx.db
      .query("user_tasks")
      .withIndex("by_user_date", (q) =>
        q.eq("userId", args.userId).eq("assignedDate", weekStart)
      )
      .collect();

    // Enrich with task details
    const enrichTask = async (userTask: (typeof dailyUserTasks)[0]) => {
      const task = await ctx.db.get(userTask.taskId);
      if (!task) return null;
      return {
        ...userTask,
        task,
        progressPercent:
          task.targetCount > 0
            ? Math.min(100, Math.round((userTask.progress / task.targetCount) * 100))
            : 0,
      };
    };

    const dailyEnriched = (
      await Promise.all(dailyUserTasks.map(enrichTask))
    ).filter(Boolean);

    const weeklyEnriched = (
      await Promise.all(weeklyUserTasks.map(enrichTask))
    ).filter(Boolean);

    // Filter: daily tasks only from today, weekly tasks only from this week
    const dailyFiltered = dailyEnriched.filter((t) => t!.task.type === "daily");
    const weeklyFiltered = weeklyEnriched.filter((t) => t!.task.type === "weekly");

    return {
      daily: dailyFiltered,
      weekly: weeklyFiltered,
      today,
      weekStart,
    };
  },
});

// ============================================================================
// getAvailableTaskTemplates - Get all active task templates (admin/system use)
// ============================================================================

export const getAvailableTaskTemplates = query({
  args: {
    type: v.optional(v.union(v.literal("daily"), v.literal("weekly"))),
  },
  handler: async (ctx, args) => {
    if (args.type) {
      return ctx.db
        .query("tasks")
        .withIndex("by_type", (q) => q.eq("type", args.type!))
        .filter((q) => q.eq(q.field("isActive"), true))
        .collect();
    }
    return ctx.db
      .query("tasks")
      .withIndex("by_active", (q) => q.eq("isActive", true))
      .collect();
  },
});

// ============================================================================
// seedTaskTemplates - One-time seed for default task templates (admin only)
// ============================================================================

export const seedTaskTemplates = mutation({
  args: {
    adminId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const admin = await ctx.db.get(args.adminId);
    if (!admin || !["admin", "super_admin"].includes(admin.role)) {
      throw new Error("Bu işlem için admin yetkisi gereklidir");
    }

    // Check if already seeded
    const existing = await ctx.db.query("tasks").take(1);
    if (existing.length > 0) {
      return { message: "Görev şablonları zaten mevcut", seeded: false };
    }

    const insertedIds: Id<"tasks">[] = [];
    for (const template of DEFAULT_TASK_TEMPLATES) {
      const id = await ctx.db.insert("tasks", {
        title: template.title,
        description: template.description,
        type: template.type,
        difficulty: template.difficulty,
        gameType: template.gameType as string | undefined,
        condition: template.condition,
        targetCount: template.targetCount,
        reward: template.reward,
        isActive: template.isActive,
      });
      insertedIds.push(id);
    }

    return { message: "Görev şablonları oluşturuldu", seeded: true, count: insertedIds.length };
  },
});

export const cleanupSlotTasks = mutation({
  args: {},
  handler: async (ctx) => {
    let templatesDeleted = 0;
    let userTasksDeleted = 0;

    const allTemplates = await ctx.db.query("tasks").collect();
    for (const t of allTemplates) {
      if (t.gameType === "slot" || t.condition.includes("slot")) {
        await ctx.db.delete(t._id);
        templatesDeleted++;
      }
    }

    const allUserTasks = await ctx.db.query("user_tasks").collect();
    for (const ut of allUserTasks) {
      const t = await ctx.db.get(ut.taskId);
      if (!t || t.gameType === "slot" || t.condition.includes("slot")) {
        await ctx.db.delete(ut._id);
        userTasksDeleted++;
      }
    }

    return { templatesDeleted, userTasksDeleted };
  }
});

export const reseedTaskTemplates = mutation({
  args: {},
  handler: async (ctx) => {
    // Delete all existing task templates (but keep user_tasks that still have valid taskIds)
    const existingTemplates = await ctx.db.query("tasks").collect();
    for (const t of existingTemplates) {
      await ctx.db.delete(t._id);
    }

    // Re-insert all templates from DEFAULT_TASK_TEMPLATES
    let insertedCount = 0;
    for (const template of DEFAULT_TASK_TEMPLATES) {
      await ctx.db.insert("tasks", {
        title: template.title,
        description: template.description,
        type: template.type,
        difficulty: template.difficulty,
        gameType: template.gameType as string | undefined,
        condition: template.condition,
        targetCount: template.targetCount,
        reward: template.reward,
        isActive: template.isActive,
      });
      insertedCount++;
    }

    return { deleted: existingTemplates.length, inserted: insertedCount };
  },
});
