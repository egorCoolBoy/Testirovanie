const { expect } = require('@playwright/test');

class ProductPage {
  constructor(page) {
    this.page = page;
    this.navButton = page.locator('button.nav-link', { hasText: 'Продукты' });
    this.listHeading = page.getByRole('heading', { name: 'Управление продуктами' });
    this.createButton = page.getByTestId('product-create');
    this.formHeadingCreate = page.getByRole('heading', { name: 'Создание нового продукта' });
    this.formHeadingEdit = page.getByRole('heading', { name: 'Редактирование продукта' });
    this.productModal = page.getByTestId('product-modal');
    this.productModalName = page.getByTestId('product-modal-name');
    this.searchInput = page.locator('#search');
    this.categoryFilter = page.locator('.filters-section select').nth(0);
    this.flagsFilter = page.locator('.filters-section select').nth(2);
  }

  async goto() {
    await this.page.goto('/');
    await expect(this.listHeading).toBeVisible({ timeout: 15000 });
  }

  async openSection() {
    await this.navButton.click();
    await expect(this.listHeading).toBeVisible({ timeout: 10000 });
  }

  async openCreateForm() {
    await this.createButton.click();
    await expect(this.formHeadingCreate).toBeVisible({ timeout: 10000 });
  }

  async fillForm(input) {
    if (input.name !== undefined) {
      await this.page.getByTestId('product-name').fill(input.name);
    }

    if (input.calories !== undefined) {
      await this.page.getByTestId('product-kcal').fill(String(input.calories));
    }

    if (input.proteins !== undefined) {
      await this.page.getByTestId('product-protein').fill(String(input.proteins));
    }

    if (input.fats !== undefined) {
      await this.page.getByTestId('product-fat').fill(String(input.fats));
    }

    if (input.carbohydrates !== undefined) {
      await this.page.getByTestId('product-carbs').fill(String(input.carbohydrates));
    }

    if (input.composition !== undefined) {
      await this.page.getByLabel('Описание продукта').fill(input.composition);
    }

    if (input.category !== undefined) {
      await this.page.getByTestId('product-category').selectOption({ label: input.category });
    }

    if (input.cookingRequirement !== undefined) {
      await this.page
        .getByTestId('product-cooking-need')
        .selectOption({ value: input.cookingRequirement });
    }

    if (typeof input.vegan === 'boolean') {
      const veganCheckbox = this.page.getByLabel('Веган');
      if (input.vegan && !(await veganCheckbox.isChecked())) {
        await veganCheckbox.check();
      }
      if (!input.vegan && (await veganCheckbox.isChecked())) {
        await veganCheckbox.uncheck();
      }
    }

    if (Array.isArray(input.photos)) {
      for (const photoUrl of input.photos) {
        await this.page.getByTestId('product-photo-url').fill(photoUrl);
        await this.page.getByTestId('product-add-photo').click();
      }
    }
  }

  async submitExpectSuccess() {
    const dialogPromise = this.page.waitForEvent('dialog', { timeout: 3000 }).catch(() => null);
    await this.page.getByTestId('product-submit').click({ noWaitAfter: true });
    const dialog = await dialogPromise;
    if (dialog) {
      await dialog.accept();
    }
    await expect(this.createButton).toBeVisible({ timeout: 10000 });
  }

  async submitExpectValidationError() {
    await this.page.getByTestId('product-submit').click();
    await expect(this.formHeadingCreate).toBeVisible({ timeout: 5000 });
  }

  cardByName(name) {
    return this.page
      .locator('[data-testid^="product-card-"]')
      .filter({ has: this.page.locator('td.name-cell', { hasText: name }) })
      .first();
  }

  async assertCardVisible(name) {
    await expect(this.cardByName(name)).toBeVisible({ timeout: 10000 });
  }

  async assertCardAbsent(name) {
    await expect(this.cardByName(name)).toHaveCount(0);
  }

  async openDetails(name) {
    await this.cardByName(name).getByTestId('product-details').click();
    await expect(this.productModal).toBeVisible({ timeout: 10000 });
    await expect(this.productModalName).toHaveText(name, { timeout: 10000 });
  }

  async openEdit(name) {
    await this.cardByName(name).getByTestId('product-edit').click();
    await expect(this.formHeadingEdit).toBeVisible({ timeout: 10000 });
  }

  async delete(name) {
    this.page.on('dialog', (dialog) => dialog.accept());
    await this.cardByName(name).getByTestId('product-delete').click();
  }

  async filterBySearch(value) {
    await this.searchInput.fill(value);
  }

  async filterByCategory(value) {
    await this.categoryFilter.selectOption({ label: value });
  }

  async filterByVegan() {
    await this.flagsFilter.selectOption('1');
  }

  visibleCards() {
    return this.page.locator('[data-testid^="product-card-"]');
  }
}

module.exports = { ProductPage };