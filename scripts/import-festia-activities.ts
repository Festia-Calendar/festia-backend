
import "dotenv/config";

import { Prisma, PrismaClient } from "@prisma/client";
import fs from "node:fs/promises";
import path from "node:path";

const prisma = new PrismaClient();
const db = prisma as any;

const JSON_PATH = path.resolve(
  process.cwd(),
  "data",
  "festia_activities_prisma_nested_location.json",
);

const ADMIN_USER_ID = 2;

type JsonRecord = Record<string, any>;

type JsonActivityFile = {
  filePath: string;
  type: string;
};

type JsonSchedule = {
  title: string | null;
  description: string | null;
  startDateTime: string;
  endDateTime: string | null;
};

type JsonActivity = {
  id: number;
  createById: number;
  name: string | null;
  tagline: string | null;
  description: string | null;
  activityType: string | null;
  phone: string | null;
  lineUrl: string | null;
  facebookUrl: string | null;
  price: number | null;
  statusActivity: string;
  statusApprove: string | null;
  startDate: string | null;
  dueDate: string | null;
  rejectReason: string | null;
  updatedById: number | null;
  isDeleted: boolean;
  deleteAt: string | null;
  viewCount: number;
  location: {
    create: {
      name: string;
      zone: string;
      province: string;
      district: string;
      subDistrict: string;
      detail: string | null;
      latitude: number;
      longitude: number;
    };
  };
  schedules: JsonSchedule[];
  activityFile: JsonActivityFile[];
};

type JsonRoot = {
  activities: JsonActivity[];
};


/* =========================================================
   TERMINAL UI — FESTIA IMPORT DASHBOARD
========================================================= */

const UI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  blue: "\x1b[34m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  white: "\x1b[37m",
  gray: "\x1b[90m",
  magenta: "\x1b[35m",
};

function color(value: string, code: string): string {
  return `${code}${value}${UI.reset}`;
}

function line(char = "─", width = 76): string {
  return char.repeat(width);
}

function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  if (hours > 0) {
    return `${hours} ชั่วโมง ${minutes} นาที ${remainingSeconds} วินาที`;
  }

  if (minutes > 0) {
    return `${minutes} นาที ${remainingSeconds} วินาที`;
  }

  return `${seconds} วินาที`;
}

function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

function progressBar(
  current: number,
  total: number,
  width = 40,
): string {
  const percent =
    total > 0 ? Math.min(100, (current / total) * 100) : 0;

  const filled = Math.round((percent / 100) * width);
  const empty = width - filled;

  return (
    color("█".repeat(filled), UI.green) +
    color("░".repeat(empty), UI.gray) +
    ` ${percent.toFixed(1)}%`
  );
}

function printHeader(): void {
  console.clear();

  console.log("");
  console.log(
    color("  FESTIA", UI.bold + UI.cyan) +
    color("  /  ACTIVITY IMPORT", UI.white),
  );
  console.log(
    color("  Database Synchronization Dashboard", UI.gray),
  );
  console.log(color(`  ${line("═")}`, UI.cyan));
}

function printSection(title: string): void {
  console.log("");
  console.log(
    color(`  ${title.toUpperCase()}`, UI.bold + UI.white),
  );
  console.log(color(`  ${line()}`, UI.gray));
}

function printInfo(label: string, value: string): void {
  console.log(
    `  ${color(label.padEnd(25), UI.gray)} ${value}`,
  );
}

function printStartup(data: {
  filePath: string;
  activities: number;
  schedules: number;
  files: number;
  adminId: number;
}): void {
  printSection("Source information");

  printInfo("JSON file", color(data.filePath, UI.cyan));
  printInfo("Activities", color(formatNumber(data.activities), UI.white));
  printInfo("Schedules", color(formatNumber(data.schedules), UI.white));
  printInfo("Activity files", color(formatNumber(data.files), UI.white));
  printInfo("Creator / Admin ID", color(String(data.adminId), UI.white));

  console.log("");
  console.log(
    color("  ✓ JSON validation completed", UI.green),
  );
  console.log(
    color("  ✓ Database administrator verified", UI.green),
  );
}

function printActivityProgress(data: {
  index: number;
  total: number;
  activityId: number;
  name: string;
  success: number;
  failed: number;
  schedules: number;
  files: number;
  totalSchedules: number;
  totalFiles: number;
  savedSchedules: number;
  savedFiles: number;
  startedAt: number;
}): void {
  const percent =
    data.total > 0
      ? (data.index / data.total) * 100
      : 0;

  console.clear();

  printHeader();

  printSection("Import progress");

  console.log(
    `  ${progressBar(data.index, data.total, 48)}`,
  );

  printInfo(
    "Activities processed",
    `${formatNumber(data.index)} / ${formatNumber(data.total)}`,
  );

  printInfo(
    "Successful",
    color(formatNumber(data.success), UI.green),
  );

  printInfo(
    "Failed",
    color(formatNumber(data.failed), data.failed > 0 ? UI.red : UI.gray),
  );

  printInfo(
    "Remaining",
    formatNumber(data.total - data.index),
  );

  printSection("Current activity");

  printInfo("Activity ID", color(String(data.activityId), UI.cyan));
  printInfo("Activity name", color(data.name || "-", UI.white));

  printInfo(
    "Schedules in activity",
    formatNumber(data.schedules),
  );

  printInfo(
    "Files in activity",
    formatNumber(data.files),
  );

  printSection("Database synchronization");

  printInfo(
    "Schedules imported",
    `${formatNumber(data.savedSchedules)} / ${formatNumber(data.totalSchedules)}`,
  );

  printInfo(
    "Files imported",
    `${formatNumber(data.savedFiles)} / ${formatNumber(data.totalFiles)}`,
  );

  printSection("Execution status");

  printInfo(
    "Progress",
    `${percent.toFixed(1)}%`,
  );

  printInfo(
    "Elapsed time",
    formatDuration(Date.now() - data.startedAt),
  );

  console.log("");
  console.log(
    color("  PROCESSING  ", UI.yellow + UI.bold) +
    color("Please wait...", UI.gray),
  );
  console.log("");
  console.log(color(`  ${line("═")}`, UI.cyan));
}

function printActivitySuccess(data: {
  index: number;
  total: number;
  activityId: number;
  name: string;
  schedules: number;
  files: number;
}): void {
  console.log(
    color("  ✓ ", UI.green) +
    color(`[${data.index}/${data.total}]`, UI.gray) +
    ` Activity ${data.activityId}  ` +
    color(data.name || "-", UI.white),
  );

  console.log(
    color(
      `      Schedules: ${data.schedules}  |  Files: ${data.files}`,
      UI.gray,
    ),
  );
}

function printActivityFailure(data: {
  activityId: number;
  name: string;
  error: unknown;
}): void {
  console.log("");
  console.log(color(`  ${line("═")}`, UI.red));
  console.log(
    color("  IMPORT FAILED", UI.bold + UI.red),
  );
  console.log(color(`  ${line()}`, UI.gray));

  printInfo("Activity ID", String(data.activityId));
  printInfo("Activity name", data.name || "-");

  console.log("");
  console.error(
    color("  Error details:", UI.red),
  );

  console.error(data.error);

  console.log("");
  console.log(
    color(
      "  Import stopped. Previous successful transactions were preserved.",
      UI.yellow,
    ),
  );

  console.log(color(`  ${line("═")}`, UI.red));
}

function printSuccessSummary(data: {
  total: number;
  success: number;
  failed: number;
  schedules: number;
  files: number;
  duration: number;
}): void {
  console.log("");
  console.log(color(`  ${line("═")}`, UI.cyan));

  printSection("Final import report");

  const status =
    data.failed === 0
      ? color("SUCCESS", UI.bold + UI.green)
      : color("COMPLETED WITH ERRORS", UI.bold + UI.yellow);

  printInfo("Import status", status);
  printInfo("Total activities", formatNumber(data.total));
  printInfo("Successful activities", color(formatNumber(data.success), UI.green));
  printInfo("Failed activities", data.failed > 0
    ? color(formatNumber(data.failed), UI.red)
    : color("0", UI.green));

  printInfo("Schedules imported", formatNumber(data.schedules));
  printInfo("Activity files imported", formatNumber(data.files));
  printInfo("Total execution time", formatDuration(data.duration));

  console.log("");
  console.log(color(`  ${line("═")}`, UI.cyan));

  if (data.failed === 0) {
    console.log(
      color(
        "  ✓ ALL ACTIVITIES IMPORTED SUCCESSFULLY",
        UI.bold + UI.green,
      ),
    );
  } else {
    console.log(
      color(
        "  ! IMPORT FINISHED WITH ERRORS",
        UI.bold + UI.yellow,
      ),
    );
  }

  console.log("");
}

/* =========================================================
   PRISMA DMMF
========================================================= */

const dmmf = (Prisma as any).dmmf;

if (!dmmf?.datamodel?.models) {
  throw new Error(
    "ไม่พบ Prisma DMMF กรุณารัน npx prisma generate ก่อน",
  );
}

const prismaModels: any[] = dmmf.datamodel.models;

function getModel(modelName: string): any {
  const model = prismaModels.find(
    (item) =>
      item.name.toLowerCase() === modelName.toLowerCase(),
  );

  if (!model) {
    throw new Error(`ไม่พบ Prisma Model: ${modelName}`);
  }

  return model;
}

function getFieldName(
  modelName: string,
  candidates: string[],
  required = true,
): string | null {
  const model = getModel(modelName);

  const field = model.fields.find(
    (item: any) =>
      candidates.includes(item.name) ||
      (item.dbName && candidates.includes(item.dbName)),
  );

  if (!field) {
    if (!required) {
      return null;
    }

    throw new Error(
      [
        `ไม่พบ Field ใน Model ${modelName}`,
        `ชื่อที่ค้นหา: ${candidates.join(", ")}`,
        `Fields ที่มี: ${model.fields
          .map((item: any) => item.name)
          .join(", ")}`,
      ].join("\n"),
    );
  }

  return field.name;
}

function makeData(
  modelName: string,
  entries: Array<[string[], any]>,
): JsonRecord {
  const result: JsonRecord = {};

  for (const [candidates, value] of entries) {
    const fieldName = getFieldName(
      modelName,
      candidates,
      false,
    );

    if (fieldName) {
      result[fieldName] = value;
    }
  }

  return result;
}

/* =========================================================
   PRISMA HELPERS
========================================================= */

function getDelegate(modelName: string): any {
  const model = getModel(modelName);

  const delegateName =
    model.name.charAt(0).toLowerCase() +
    model.name.slice(1);

  const delegate = db[delegateName];

  if (!delegate) {
    throw new Error(
      `ไม่พบ Prisma delegate: prisma.${delegateName}`,
    );
  }

  return delegate;
}

function parseDate(
  value: string | null | undefined,
  fieldName: string,
): Date | null {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(
      `วันที่ไม่ถูกต้องใน ${fieldName}: ${value}`,
    );
  }

  return date;
}

function requireDate(
  value: string | null | undefined,
  fieldName: string,
): Date {
  const date = parseDate(value, fieldName);

  if (!date) {
    throw new Error(
      `ไม่พบวันที่ที่จำเป็น: ${fieldName}`,
    );
  }

  return date;
}

function validateCoordinate(
  latitude: unknown,
  longitude: unknown,
  activityId: number,
): void {
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    throw new Error(
      `Activity ${activityId}: พิกัดไม่ครบหรือไม่ใช่ตัวเลข`,
    );
  }

  if (latitude < -90 || latitude > 90) {
    throw new Error(
      `Activity ${activityId}: latitude อยู่นอกช่วง`,
    );
  }

  if (longitude < -180 || longitude > 180) {
    throw new Error(
      `Activity ${activityId}: longitude อยู่นอกช่วง`,
    );
  }
}

/* =========================================================
   VALIDATION
========================================================= */

function validateActivities(
  activities: JsonActivity[],
): void {
  if (!Array.isArray(activities)) {
    throw new Error("JSON ต้องมี activities เป็น Array");
  }

  if (activities.length === 0) {
    throw new Error("ไม่พบข้อมูลกิจกรรมใน JSON");
  }

  const ids = new Set<number>();

  for (const activity of activities) {
    if (
      !Number.isInteger(activity.id) ||
      activity.id <= 0
    ) {
      throw new Error(
        `พบ Activity ID ไม่ถูกต้อง: ${activity.id}`,
      );
    }

    if (ids.has(activity.id)) {
      throw new Error(
        `พบ Activity ID ซ้ำใน JSON: ${activity.id}`,
      );
    }

    ids.add(activity.id);

    if (activity.createById !== ADMIN_USER_ID) {
      throw new Error(
        `Activity ${activity.id}: createById ต้องเป็น ${ADMIN_USER_ID}`,
      );
    }

    if (!activity.location?.create) {
      throw new Error(
        `Activity ${activity.id}: ไม่มี location.create`,
      );
    }

    const location = activity.location.create;

    if (
      !location.name ||
      !location.zone ||
      !location.province ||
      !location.district ||
      !location.subDistrict
    ) {
      throw new Error(
        `Activity ${activity.id}: ข้อมูล Location ไม่ครบ`,
      );
    }

    validateCoordinate(
      location.latitude,
      location.longitude,
      activity.id,
    );

    if (!Array.isArray(activity.schedules)) {
      throw new Error(
        `Activity ${activity.id}: schedules ต้องเป็น Array`,
      );
    }

    if (!Array.isArray(activity.activityFile)) {
      throw new Error(
        `Activity ${activity.id}: activityFile ต้องเป็น Array`,
      );
    }

    for (const schedule of activity.schedules) {
      requireDate(
        schedule.startDateTime,
        `Activity ${activity.id} schedule.startDateTime`,
      );

      if (
        schedule.endDateTime !== null &&
        schedule.endDateTime !== undefined
      ) {
        requireDate(
          schedule.endDateTime,
          `Activity ${activity.id} schedule.endDateTime`,
        );
      }
    }

    for (const file of activity.activityFile) {
      if (
        typeof file.filePath !== "string" ||
        file.filePath.trim() === ""
      ) {
        throw new Error(
          `Activity ${activity.id}: พบ filePath ว่าง`,
        );
      }

      if (
        !["COVER", "GALLERY", "VIDEO", "LOGO"].includes(
          file.type,
        )
      ) {
        throw new Error(
          `Activity ${activity.id}: ImageType ไม่ถูกต้อง (${file.type})`,
        );
      }
    }
  }
}

/* =========================================================
   DATA MAPPING
========================================================= */

function makeLocationData(
  location: JsonActivity["location"]["create"],
): JsonRecord {
  return makeData("Location", [
    [["name", "lt_name"], location.name],
    [["zone", "lt_zone"], location.zone],
    [["province", "lt_province"], location.province],
    [["district", "lt_district"], location.district],
    [
      ["subDistrict", "lt_sub_district"],
      location.subDistrict,
    ],
    [["detail", "lt_detail"], location.detail],
    [["latitude", "lt_latitude"], location.latitude],
    [["longitude", "lt_longitude"], location.longitude],
  ]);
}

function makeActivityData(
  activity: JsonActivity,
  locationId: number,
): JsonRecord {
  return makeData("Activity", [
    [["id", "pk_id"], activity.id],
    [["locationId", "pk_location_id"], locationId],
    [["createById", "pk_create_by"], ADMIN_USER_ID],
    [["name", "pk_name"], activity.name],
    [["tagline", "pk_tagline"], activity.tagline],
    [["description", "pk_description"], activity.description],
    [
      ["activityType", "pk_activity_type"],
      activity.activityType,
    ],
    [["phone", "pk_phone"], activity.phone],
    [["lineUrl", "pk_line_url"], activity.lineUrl],
    [["facebookUrl", "pk_facebook_url"], activity.facebookUrl],
    [["price", "pk_price"], activity.price],
    [
      ["statusActivity", "pk_status_activity"],
      activity.statusActivity,
    ],
    [
      ["statusApprove", "pk_status_approve"],
      activity.statusApprove,
    ],
    [
      ["startDate", "pk_start_date"],
      parseDate(activity.startDate, "activity.startDate"),
    ],
    [
      ["dueDate", "pk_due_date"],
      parseDate(activity.dueDate, "activity.dueDate"),
    ],
    [
      ["rejectReason", "pk_reject_reason"],
      activity.rejectReason,
    ],
    [
      ["updatedById", "pk_updated_by"],
      activity.updatedById,
    ],
    [
      ["isDeleted", "pk_is_deleted"],
      activity.isDeleted,
    ],
    [
      ["deleteAt", "pk_delete_at"],
      parseDate(activity.deleteAt, "activity.deleteAt"),
    ],
    [
      ["viewCount", "pk_view_count"],
      activity.viewCount,
    ],
    [["updatedAt", "pk_updated_at"], new Date()],
  ]);
}

function makeScheduleData(
  activityId: number,
  schedule: JsonSchedule,
): JsonRecord {
  const startDateTime = requireDate(
    schedule.startDateTime,
    "schedule.startDateTime",
  );

  const scheduleModel = getModel("ActivitySchedule");

  const endDateField = scheduleModel.fields.find(
    (field: any) =>
      ["endDateTime", "as_end_datetime"].includes(field.name) ||
      ["endDateTime", "as_end_datetime"].includes(field.dbName),
  );

  if (!endDateField) {
    throw new Error(
      "ไม่พบ endDateTime ใน ActivitySchedule",
    );
  }

  let endDateTime: Date | null;

  if (schedule.endDateTime) {
    endDateTime = requireDate(
      schedule.endDateTime,
      "schedule.endDateTime",
    );
  } else {
    endDateTime = endDateField.isRequired
      ? startDateTime
      : null;
  }

  return makeData("ActivitySchedule", [
    [
      ["activityId", "as_activity_id"],
      activityId,
    ],
    [
      ["title", "as_title"],
      schedule.title,
    ],
    [
      ["description", "as_description"],
      schedule.description,
    ],
    [
      ["startDateTime", "as_start_datetime"],
      startDateTime,
    ],
    [
      ["endDateTime", "as_end_datetime"],
      endDateTime,
    ],
  ]);
}

function makeActivityFileData(
  activityId: number,
  file: JsonActivityFile,
): JsonRecord {
  return makeData("ActivityFile", [
    [
      ["activityId", "pf_activity_id"],
      activityId,
    ],
    [
      ["filePath", "pf_image"],
      file.filePath,
    ],
    [
      ["type", "pf_type"],
      file.type,
    ],
  ]);
}

/* =========================================================
   IMPORT ONE ACTIVITY
========================================================= */

async function importOneActivity(
  activity: JsonActivity,
): Promise<void> {
  await db.$transaction(
    async (tx: any) => {
      const activityIdField = getFieldName(
        "Activity",
        ["id", "pk_id"],
      )!;

      const activityLocationIdField = getFieldName(
        "Activity",
        ["locationId", "pk_location_id"],
      )!;

      const locationIdField = getFieldName(
        "Location",
        ["id", "lt_id"],
      )!;

      const activityDelegate = tx.activity;
      const locationDelegate = tx.location;
      const scheduleDelegate = tx.activitySchedule;
      const activityFileDelegate = tx.activityFile;

      if (
        !activityDelegate ||
        !locationDelegate ||
        !scheduleDelegate ||
        !activityFileDelegate
      ) {
        throw new Error(
          "ไม่พบ Prisma delegate ที่จำเป็นสำหรับ Import",
        );
      }

      const existingActivity =
        await activityDelegate.findUnique({
          where: {
            [activityIdField]: activity.id,
          },
          select: {
            [activityLocationIdField]: true,
          },
        });

      const locationData = makeLocationData(
        activity.location.create,
      );

      let locationId: number;

      const oldLocationId =
        existingActivity?.[activityLocationIdField];

      if (oldLocationId) {
        const updatedLocation =
          await locationDelegate.update({
            where: {
              [locationIdField]: oldLocationId,
            },
            data: locationData,
          });

        locationId = updatedLocation[locationIdField];
      } else {
        const createdLocation =
          await locationDelegate.create({
            data: locationData,
          });

        locationId = createdLocation[locationIdField];
      }

      const activityData = makeActivityData(
        activity,
        locationId,
      );

      const createData = {
        ...activityData,
      };

      const updateData = {
        ...activityData,
      };

      delete updateData[activityIdField];

      await activityDelegate.upsert({
        where: {
          [activityIdField]: activity.id,
        },
        create: createData,
        update: updateData,
      });

      const scheduleActivityIdField = getFieldName(
        "ActivitySchedule",
        ["activityId", "as_activity_id"],
      )!;

      await scheduleDelegate.deleteMany({
        where: {
          [scheduleActivityIdField]: activity.id,
        },
      });

      const scheduleData = activity.schedules.map(
        (schedule) =>
          makeScheduleData(activity.id, schedule),
      );

      if (scheduleData.length > 0) {
        await scheduleDelegate.createMany({
          data: scheduleData,
        });
      }

      const activityFileActivityIdField = getFieldName(
        "ActivityFile",
        ["activityId", "pf_activity_id"],
      )!;

      await activityFileDelegate.deleteMany({
        where: {
          [activityFileActivityIdField]: activity.id,
        },
      });

      const activityFileData =
        activity.activityFile.map((file) =>
          makeActivityFileData(activity.id, file),
        );

      if (activityFileData.length > 0) {
        await activityFileDelegate.createMany({
          data: activityFileData,
        });
      }
    },
    {
      maxWait: 10000,
      timeout: 120000,
    },
  );
}

/* =========================================================
   MAIN
========================================================= */

async function main(): Promise<void> {
  const startedAt = Date.now();

  printHeader();

  console.log(
    color("  กำลังอ่านไฟล์ข้อมูลกิจกรรม...", UI.cyan),
  );

  console.log(`  ${color(JSON_PATH, UI.gray)}`);

  const raw = await fs.readFile(JSON_PATH, "utf-8");
  const json = JSON.parse(raw) as JsonRoot;
  const activities = json.activities;

  validateActivities(activities);

  const totalSchedules = activities.reduce(
    (sum, activity) => sum + activity.schedules.length,
    0,
  );

  const totalFiles = activities.reduce(
    (sum, activity) => sum + activity.activityFile.length,
    0,
  );

  printSection("DATA VALIDATION");

  printInfo("ตรวจสอบ JSON", color("ผ่าน ✓", UI.green));
  printInfo("Activities", String(activities.length));
  printInfo("Schedules", String(totalSchedules));
  printInfo("Activity Files", String(totalFiles));

  const userIdField = getFieldName(
    "User",
    ["id", "us_id"],
  )!;

  const admin = await db.user.findUnique({
    where: {
      [userIdField]: ADMIN_USER_ID,
    },
    select: {
      [userIdField]: true,
    },
  });

  if (!admin) {
    throw new Error(
      `ไม่พบ User ID ${ADMIN_USER_ID} กรุณาตรวจสอบ Admin ในฐานข้อมูล`,
    );
  }

  console.log("");
  console.log(
    color(
      `  ✓ ตรวจพบ Admin User ID ${ADMIN_USER_ID}`,
      UI.green,
    ),
  );

  let success = 0;
  let failed = 0;
  let savedSchedules = 0;
  let savedFiles = 0;

  for (
    let index = 0;
    index < activities.length;
    index++
  ) {
    const activity = activities[index];

    printActivityProgress({
      index: index + 1,
      total: activities.length,
      activityId: activity.id,
      name: activity.name || "-",
      success,
      failed,
      schedules: activity.schedules.length,
      files: activity.activityFile.length,
      totalSchedules,
      totalFiles,
      savedSchedules,
      savedFiles,
      startedAt,
    });

    try {
      await importOneActivity(activity);

      success++;

      savedSchedules += activity.schedules.length;
      savedFiles += activity.activityFile.length;

      console.log(
        color(
          `  ✓ IMPORTED: ${activity.id} | ${activity.name}`,
          UI.green,
        ),
      );
    } catch (error) {
      failed++;

      console.clear();

      console.log("");
      console.log(color("  ✕ IMPORT FAILED", UI.red));
      console.log(color(`  ${line("═", 62)}`, UI.red));

      printInfo("Activity ID", String(activity.id));
      printInfo("ชื่อกิจกรรม", activity.name || "-");

      printInfo(
        "รูปภาพในรายการ",
        String(activity.activityFile.length),
      );

      printInfo(
        "Schedules ในรายการ",
        String(activity.schedules.length),
      );

      console.log("");
      console.error(error);

      console.log("");
      console.log(
        color(
          "  หยุด Import ทันทีเพื่อป้องกันข้อมูลผิดพลาด",
          UI.red,
        ),
      );

      throw error;
    }
  }

  printSuccessSummary({
    total: activities.length,
    success,
    failed,
    schedules: savedSchedules,
    files: savedFiles,
    duration: Date.now() - startedAt,
  });
}

/* =========================================================
   EXECUTION
========================================================= */

main()
  .catch((error) => {
    console.error("");
    console.error(
      color("  ✕ FESTIA IMPORT FAILED", UI.red),
    );
    console.error(
      color(`  ${line("═", 62)}`, UI.red),
    );
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
