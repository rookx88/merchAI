import { prisma } from "@/lib/prisma";

type StoreStatusInput = "GREEN" | "YELLOW" | "RED";

type TaskDemand = {
  recommendationId: string;
  taskType: string;
  requiredMinutes: number;
  workcenter: string;
  minSkillLevel: string;
  priorityScore: number;
};

function skillRank(level: string) {
  if (level === "L3") return 3;
  if (level === "L2") return 2;
  return 1;
}

function zoneTaskType(zoneName: string) {
  if (zoneName.includes("Endcap")) return "ENDCAP_STOCK_AND_SCAN";
  if (zoneName.includes("Front Table")) return "FRONT_TABLE_RECOVERY_AND_SCAN";
  if (zoneName.includes("Feature Wall")) return "FEATURE_WALL_BRAND_SCAN";
  return "AISLE_REPLENISHMENT";
}

function statusMultiplier(status: StoreStatusInput, standard: { redStoreMultiplier: number; yellowStoreMultiplier: number }) {
  if (status === "RED") return standard.redStoreMultiplier;
  if (status === "YELLOW") return standard.yellowStoreMultiplier;
  return 1;
}

export async function allocateStaffingForRun(params: {
  runId: string;
  storeStatus: StoreStatusInput;
  shiftDate?: Date;
}) {
  const shiftDate = params.shiftDate ?? new Date();
  shiftDate.setHours(0, 0, 0, 0);

  const [run, standards, shifts] = await Promise.all([
    prisma.recommendationRun.findUnique({
      where: { id: params.runId },
      include: {
        items: {
          include: { zone: true },
          orderBy: { zoneUtilityScore: "desc" },
        },
      },
    }),
    prisma.laborStandard.findMany(),
    prisma.laborShift.findMany({
      where: { shiftDate },
      include: { associate: true },
      orderBy: [{ startMinute: "asc" }],
    }),
  ]);

  if (!run) {
    throw new Error("Recommendation run not found for staffing.");
  }
  if (shifts.length === 0) {
    throw new Error("No labor shifts available for staffing allocation.");
  }

  const standardsMap = new Map(standards.map((standard) => [standard.taskType, standard]));
  const newTalentRatio = Number((shifts.filter((shift) => shift.isNewTalent).length / shifts.length).toFixed(3));

  const demands: TaskDemand[] = [];
  for (const item of run.items) {
    if (item.pullUnits <= 0) continue;
    const zoneTask = zoneTaskType(item.zone.name);
    const zoneStandard = standardsMap.get(zoneTask);
    const pullStandard = standardsMap.get("PULL_AND_STAGE");
    if (!zoneStandard || !pullStandard) continue;

    const zoneMinutes = Math.ceil(
      (zoneStandard.baseMinutes + Math.max(0, item.recommendedFacings - 1) * 2) *
        statusMultiplier(params.storeStatus, zoneStandard),
    );
    demands.push({
      recommendationId: item.id,
      taskType: zoneTask,
      requiredMinutes: zoneMinutes,
      workcenter: zoneStandard.workcenter,
      minSkillLevel: zoneStandard.minSkillLevel,
      priorityScore: item.zoneUtilityScore,
    });

    const pullMinutes = Math.ceil(
      (pullStandard.baseMinutes + Math.max(1, Math.ceil(item.pullUnits / 12))) *
        statusMultiplier(params.storeStatus, pullStandard),
    );
    demands.push({
      recommendationId: item.id,
      taskType: "PULL_AND_STAGE",
      requiredMinutes: pullMinutes,
      workcenter: "TRAILER",
      minSkillLevel: pullStandard.minSkillLevel,
      priorityScore: item.zoneUtilityScore,
    });
  }

  demands.sort((a, b) => b.priorityScore - a.priorityScore);
  const shiftState = shifts.map((shift) => ({
    shift,
    available: Math.max(0, shift.endMinute - shift.startMinute - shift.breakMinutes),
    cursor: shift.startMinute,
  }));

  const staffingPlan = await prisma.staffingPlan.create({
    data: {
      runId: run.id,
      shiftDate,
      storeStatus: params.storeStatus,
      newTalentRatio,
      totalAssignedMinutes: 0,
      totalPlannedMinutes: demands.reduce((sum, demand) => sum + demand.requiredMinutes, 0),
    },
  });

  let totalAssigned = 0;
  for (const demand of demands) {
    const target = shiftState
      .filter(
        (candidate) =>
          candidate.available >= demand.requiredMinutes &&
          skillRank(candidate.shift.associate.skillLevel) >= skillRank(demand.minSkillLevel) &&
          (candidate.shift.workcenter === demand.workcenter ||
            (demand.workcenter === "SALESFLOOR" && candidate.shift.workcenter === "STOCKING")),
      )
      .sort((a, b) => b.available - a.available)[0];

    if (!target) {
      await prisma.staffingException.create({
        data: {
          staffingPlanId: staffingPlan.id,
          recommendationId: demand.recommendationId,
          reasonCode: "LABOR_SHORTFALL_OR_SKILL_MISMATCH",
          requiredMinutes: demand.requiredMinutes,
          missingMinutes: demand.requiredMinutes,
        },
      });
      continue;
    }

    const talentMultiplier = target.shift.isNewTalent ? standardsMap.get(demand.taskType)?.newTalentMultiplier ?? 1.2 : 1;
    const allocatedMinutes = Math.ceil(demand.requiredMinutes * talentMultiplier);
    if (allocatedMinutes > target.available) {
      await prisma.staffingException.create({
        data: {
          staffingPlanId: staffingPlan.id,
          recommendationId: demand.recommendationId,
          reasonCode: "INSUFFICIENT_SHIFT_CAPACITY",
          requiredMinutes: allocatedMinutes,
          missingMinutes: allocatedMinutes - target.available,
        },
      });
      continue;
    }

    const startMinute = target.cursor;
    const endMinute = startMinute + allocatedMinutes;
    await prisma.staffingAssignment.create({
      data: {
        staffingPlanId: staffingPlan.id,
        recommendationId: demand.recommendationId,
        associateId: target.shift.associateId,
        shiftId: target.shift.id,
        taskType: demand.taskType,
        allocatedMinutes,
        startMinute,
        endMinute,
        confidence: Number((Math.min(1, target.available / Math.max(allocatedMinutes, 1))).toFixed(3)),
      },
    });
    target.available -= allocatedMinutes;
    target.cursor = endMinute;
    totalAssigned += allocatedMinutes;
  }

  await prisma.staffingPlan.update({
    where: { id: staffingPlan.id },
    data: { totalAssignedMinutes: totalAssigned },
  });

  const [assignmentCount, exceptionCount] = await Promise.all([
    prisma.staffingAssignment.count({ where: { staffingPlanId: staffingPlan.id } }),
    prisma.staffingException.count({ where: { staffingPlanId: staffingPlan.id } }),
  ]);

  return {
    staffingPlanId: staffingPlan.id,
    shiftDate: staffingPlan.shiftDate,
    storeStatus: staffingPlan.storeStatus,
    newTalentRatio: staffingPlan.newTalentRatio,
    totalAssignedMinutes: totalAssigned,
    totalPlannedMinutes: staffingPlan.totalPlannedMinutes,
    assignmentCount,
    exceptionCount,
  };
}

function toClock(minute: number) {
  const h = Math.floor(minute / 60)
    .toString()
    .padStart(2, "0");
  const m = (minute % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export async function getStaffingTimelineForRun(runId: string) {
  const run = await prisma.recommendationRun.findUnique({
    where: { id: runId },
    include: {
      staffingPlan: {
        include: {
          assignments: {
            include: {
              associate: true,
              shift: true,
              recommendation: {
                include: {
                  sku: true,
                  zone: true,
                },
              },
            },
            orderBy: [{ startMinute: "asc" }],
          },
          exceptions: {
            include: {
              recommendation: {
                include: {
                  sku: true,
                  zone: true,
                },
              },
            },
            orderBy: [{ createdAt: "asc" }],
          },
        },
      },
    },
  });

  if (!run) {
    throw new Error("Run not found.");
  }
  if (!run.staffingPlan) {
    throw new Error("No staffing plan found for run.");
  }

  const groupedByWorkcenter = new Map<
    string,
    Array<{
      associateCode: string;
      associateName: string;
      taskType: string;
      start: string;
      end: string;
      allocatedMinutes: number;
      skuCode: string;
      zone: string;
      confidence: number;
    }>
  >();

  for (const assignment of run.staffingPlan.assignments) {
    const center = assignment.shift.workcenter;
    const existing = groupedByWorkcenter.get(center) ?? [];
    existing.push({
      associateCode: assignment.associate.associateCode,
      associateName: assignment.associate.name,
      taskType: assignment.taskType,
      start: toClock(assignment.startMinute),
      end: toClock(assignment.endMinute),
      allocatedMinutes: assignment.allocatedMinutes,
      skuCode: assignment.recommendation.sku.skuCode,
      zone: assignment.recommendation.zone.name,
      confidence: assignment.confidence,
    });
    groupedByWorkcenter.set(center, existing);
  }

  return {
    runId: run.id,
    status: run.status,
    staffingPlanId: run.staffingPlan.id,
    shiftDate: run.staffingPlan.shiftDate,
    storeStatus: run.staffingPlan.storeStatus,
    totals: {
      assignedMinutes: run.staffingPlan.totalAssignedMinutes,
      plannedMinutes: run.staffingPlan.totalPlannedMinutes,
      assignmentCount: run.staffingPlan.assignments.length,
      exceptionCount: run.staffingPlan.exceptions.length,
    },
    byWorkcenter: Array.from(groupedByWorkcenter.entries()).map(([workcenter, assignments]) => ({
      workcenter,
      assignments,
    })),
    exceptions: run.staffingPlan.exceptions.map((entry) => ({
      reasonCode: entry.reasonCode,
      requiredMinutes: entry.requiredMinutes,
      missingMinutes: entry.missingMinutes,
      skuCode: entry.recommendation.sku.skuCode,
      zone: entry.recommendation.zone.name,
    })),
  };
}

