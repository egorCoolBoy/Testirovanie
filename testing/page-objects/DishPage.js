const { expect } = require('@playwright/test');

class DishPage {
  constructor(page) {
    this.page = page;
    this.navButton = page.locator('button.nav-link', { hasText: 'Блюда' });
    this.listHeading = page.getByRole('heading', { name: 'Управление блюдами' });
    this.createButton = page.getByTestId('dish-create');
    this.formHeadingCreate = page.getByRole('heading', { name: 'Создание нового блюда' });
    this.formHeadingEdit = page.getByRole('heading', { name: 'Редактирование блюда' });
    this.detailModal = page.getByTestId('dish-modal');
    this.detailModalName = page.getByTestId('dish-modal-name');
    this.searchInput = page.locator('#search-input');
    this.categoryFilter = page.locator('#category-filter');
    this.veganFilter = page.locator('#flags-filter input[name="vegan"]');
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
      await this.page.getByTestId('dish-name').fill(input.name);
    }

    if (input.category !== undefined) {
      await this.page.getByTestId('dish-category').selectOption({ label: input.category });
    }

    if (input.portionSize !== undefined) {
      await this.page.getByTestId('dish-portion').fill(String(input.portionSize));
    }

    const productSelect = this.page.getByTestId('ingredient-product');
    if (input.productOptionLabel) {
      await productSelect.selectOption({ label: input.productOptionLabel });
    } else {
      const firstProductValue = await productSelect
        .locator('option:not([value=""])')
        .first()
        .getAttribute('value');
      expect(firstProductValue).not.toBeNull();
      await productSelect.selectOption(firstProductValue);
    }

    if (input.quantity !== undefined) {
      await this.page.getByTestId('ingredient-amount').fill(String(input.quantity));
    }

    // Считываем реальное значение инпута после реактивного обновления фронта
    const actualQtyStr = await this.page.getByTestId('ingredient-amount').inputValue();
    const quantityValue = actualQtyStr ? Number(actualQtyStr) : 0;

    if (quantityValue <= 0) {
      const dialogPromise = this.page.waitForEvent('dialog', { timeout: 2000 }).catch(() => null);
      await this.page.getByTestId('add-ingredient-button').click();
      const dialog = await dialogPromise;
      if (dialog) {
        await dialog.accept();
        return;
      }

      // Fallbacks: если диалога нет — проверьте inline-ошибки
      const inlineError = this.page.locator('.error, .error-message');
      if ((await inlineError.count()) > 0) {
        return;
      }

      // Если UI автокорректирует значение — ничего не делаем и позволяем добавлению пройти дальше
    }

    await this.page.getByTestId('add-ingredient-button').click();
    await expect(this.page.getByRole('button', { name: 'Пересчитать КБЖУ по составу' })).toBeEnabled({
      timeout: 5000,
    });
    await this.page.getByRole('button', { name: 'Пересчитать КБЖУ по составу' }).click();
  }

  async submitExpectSuccess() {
    // Попытка поймать alert-диалог, но если его нет — дождёмся закрытия формы/появления кнопки создания
    const dialogPromise = this.page.waitForEvent('dialog', { timeout: 3000 }).catch(() => null);
    await this.page.getByTestId('dish-submit').click({ noWaitAfter: true });
    const dialog = await dialogPromise;
    if (dialog) {
      await dialog.accept();
    }

    await expect(this.createButton).toBeVisible({ timeout: 10000 });
  }

  async submitExpectValidationError() {
    await this.page.getByTestId('dish-submit').click();
    await expect(this.formHeadingCreate).toBeVisible({ timeout: 5000 });
  }

  cardByName(name) {
    return this.page
      .locator('[data-testid^="dish-card-"]')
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
    await this.cardByName(name).getByTestId('dish-view').click();
    await expect(this.detailModal).toBeVisible({ timeout: 10000 });
    await expect(this.detailModalName).toHaveText(name, { timeout: 10000 });
  }

  async openEdit(name) {
    await this.cardByName(name).getByTestId('dish-edit').click();
    await expect(this.formHeadingEdit).toBeVisible({ timeout: 10000 });
  }

  async delete(name) {
    this.page.on('dialog', (dialog) => dialog.accept());
    await this.openDetails(name);
    await this.page.getByTestId('dish-delete').click();
    await expect(this.listHeading).toBeVisible({ timeout: 10000 });
  }

  async filterBySearch(value) {
    await this.searchInput.fill(value);
  }

  async filterByCategory(value) {
    await this.categoryFilter.selectOption({ label: value });
  }

  async filterByVegan() {
    await this.veganFilter.check();
  }

  visibleCards() {
    return this.page.locator('[data-testid^="dish-card-"]');
  }
}

module.exports = { DishPage };