"use server";

import { goString, qevalString } from "@/lib/chain";
import { MOVES_PATH } from "@/lib/config";

/** Asks the moves realm whether a recipe is valid: "ok <cost>" or the reason it isn't. */
export async function checkRecipe(recipe: string): Promise<string> {
  if (recipe.length > 64) return "recipe: too long";
  try {
    return await qevalString(MOVES_PATH, `Check(${goString(recipe)})`);
  } catch (e) {
    return "Couldn't reach the chain: " + (e as Error).message;
  }
}
