import { NextResponse } from "next/server";

import {
  failure,
  patientContext,
} from "../_calgpt-patient";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const ctx = await patientContext(
      req,
      body?.patientId
    );

    if (ctx.response) return ctx.response;

    const category =
      body.meal_type ??
      body.category ??
      "Meal";

    const description =
      body.visible_food ??
      body.description;

    const groups =
      body.detected_groups ??
      body.food_group ??
      "";

    if (
      ![
        "Breakfast",
        "Lunch",
        "Dinner",
        "Snack",
        "Meal",
      ].includes(category) ||
      typeof description !== "string" ||
      !description.trim() ||
      description.length > 500 ||
      typeof groups !== "string" ||
      groups.length > 300
    ) {
      return failure(
        "Enter a valid meal description and category",
        400
      );
    }

    const nutrition_estimates_v1: Record<
      string,
      number
    > = {};

    if (ctx.adult) {
      for (const key of [
        "protein_g",
        "carbs_g",
        "fat_g",
        "sugar_g",
        "fibre_g",
      ]) {
        const v =
          body.nutrition_estimates_v1?.[key];

        if (
          typeof v === "number" &&
          Number.isFinite(v) &&
          v >= 0 &&
          v <= 5000
        ) {
          nutrition_estimates_v1[key] =
            Math.round(v * 10) / 10;
        }
      }
    }

    const dataToSave = {
      category,
      description: description.trim(),
      food_group: groups,
      confidence: body.confidence,

      ...(ctx.adult
        ? {
            calories: body.calories,
            nutrition_estimates_v1,
          }
        : {}),
    };

    const { data, error } = await ctx.client.rpc(
      "calgpt_dashboard_save_meal_v1",
      {
        p_id: ctx.patientId,
        p_data: dataToSave,
      }
    );

    if (error || !data?.id) {
      console.error(
        "CalGPT meal save failed",
        error?.code || "no_record_returned"
      );

      return failure(
        "Meal could not be saved. Check the entry and try again.",
        500
      );
    }

    return NextResponse.json({
      success: true,
      data: [data],
    });

  } catch {
    return failure(
      "Meal could not be saved.",
      500
    );
  }
}
