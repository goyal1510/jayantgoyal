import { expect, test } from "@playwright/test";

test("mounts the native editor, switches workbooks, and offers cloud save", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/spreadsheet-lab");
  await expect(
    page.getByRole("textbox", { name: "Spreadsheet name" }),
  ).toHaveValue("Sales Dashboard", { timeout: 30_000 });
  await expect(
    page.getByRole("button", { name: "Save", exact: true }),
  ).toBeEnabled({ timeout: 60_000 });
  await expect
    .poll(() =>
      page.locator("canvas").evaluateAll((canvases) =>
        canvases.some((canvas) => {
          const bounds = canvas.getBoundingClientRect();
          return bounds.width > 500 && bounds.height > 300;
        }),
      ),
    )
    .toBe(true);
  const books = page.getByRole("navigation", { name: "Open workbooks" });
  await books.getByRole("button", { name: "Sales", exact: true }).click();
  await expect(page.getByRole("tab", { name: "January" })).toBeVisible();
  await books.getByRole("button", { name: "Dashboard", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Summary" })).toBeVisible();
  await page.getByRole("button", { name: "Workbook actions" }).click();
  await page.getByRole("menuitem", { name: "Update sample sales" }).click();
  await expect(
    page.getByText("Sales updated. Dashboard recalculated."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByText("Sign in to save your spreadsheet."),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
