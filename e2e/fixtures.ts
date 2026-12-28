import { expect, Locator, Page, test } from '@playwright/test';

export { expect, test };

/** "Today" in every test: 15 January 2026. */
export const TODAY = new Date('2026-01-15T10:00:00Z');

export interface Expense {
  name: string;
  /** Stored as d.m.yyyy, e.g. "12.1.2026". */
  date: string;
  category: string;
  amount: number;
}

/** A small set of saved expenses across two months. */
export const SAMPLE_EXPENSES: Expense[] = [
  { name: 'Weekly groceries', date: '12.1.2026', category: 'Food', amount: 64.3 },
  { name: 'Monthly train pass', date: '10.1.2026', category: 'Transport', amount: 49 },
  { name: 'Car service', date: '3.1.2026', category: 'Car', amount: 120 },
  { name: 'Christmas dinner', date: '24.12.2025', category: 'Food', amount: 85.5 },
];

/**
 * Prepares a fresh app session: fixed "today", no animations, and optionally
 * some saved expenses. Saved data is only written once, so reloading the page
 * shows what the app itself stored.
 */
export async function startApp(page: Page, options: { expenses?: Expense[]; path?: string } = {}) {
  await page.clock.setFixedTime(TODAY);
  await page.addInitScript(expenses => {
    // No animations, and no scroll assist: on focus it briefly clones the input
    // (to scroll it above a phone keyboard), so a field could match twice.
    (window as unknown as { Ionic: unknown }).Ionic = { config: { animated: false, scrollAssist: false } };
    if (expenses && !sessionStorage.getItem('e2e-seeded')) {
      localStorage.setItem('expenses', JSON.stringify(expenses));
      sessionStorage.setItem('e2e-seeded', 'yes');
    }
  }, options.expenses ?? null);
  await page.goto(options.path ?? '/');
  await page.locator('ion-content.hydrated').first().waitFor();
}

/** Helpers for the "Add Expense" screen. */
export class AddExpenseScreen {
  constructor(private page: Page) {}

  readonly name = this.page.getByLabel('Enter expense name');
  readonly amount = this.page.getByLabel('Enter spent amount');
  readonly date = this.page.getByLabel('Enter the date of purchase');
  readonly category = this.page.locator('app-add-expense ion-select');
  readonly addButton = this.page.getByRole('button', { name: 'Add to Expense' });
  readonly viewButton = this.page.getByRole('button', { name: 'View Expenses' });

  async chooseCategory(category: string) {
    await this.category.click();
    const alert = this.page.locator('ion-alert');
    await alert.getByRole('radio', { name: category }).click();
    await alert.getByRole('button', { name: 'OK' }).click();
    await expect(alert).toHaveCount(0);
  }

  async addExpense(expense: { name: string; amount: string; category?: string }) {
    await this.name.fill(expense.name);
    if (expense.category) {
      await this.chooseCategory(expense.category);
    }
    await this.amount.fill(expense.amount);
    await this.addButton.click();
    // The form clears once the expense is saved. (The "Expense is added" toast is
    // covered by the unit tests: it only shows for 1 s, too short to catch reliably here.)
    await expect(this.name).toHaveValue('');
  }
}

/** Helpers for the "View Expenses" screen. */
export class ViewExpensesScreen {
  constructor(private page: Page) {}

  readonly items = this.page.locator('ion-item.expense-item');
  readonly footer = this.page.locator('ion-footer');
  readonly search = this.page.locator('ion-searchbar input');

  item(name: string): Locator {
    return this.items.filter({ hasText: name });
  }

  /** The expense names in the order shown. */
  async names(): Promise<string[]> {
    return this.items.locator('p:first-of-type').allTextContents();
  }

  /** Picks an option in the "Category" or "Sort by" popover. */
  async choose(select: 'Category' | 'Sort by', option: string) {
    const cls = select === 'Category' ? 'category-select' : 'sort-select';
    await this.page.locator(`ion-select.${cls}`).click();
    const popover = this.page.locator('ion-popover');
    await popover.getByRole('radio', { name: option }).click();
    await expect(popover).toHaveCount(0);
  }

  async delete(name: string) {
    await this.item(name).locator('ion-button.delete-button').click();
  }
}
