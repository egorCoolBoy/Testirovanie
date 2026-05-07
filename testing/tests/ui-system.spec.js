const { test, expect } = require('@playwright/test');
const { ProductPage } = require('../page-objects/ProductPage');
const { DishPage } = require('../page-objects/DishPage');

function uniqueName(prefix) {
  const seed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  return `${prefix}-${seed}`;
}

async function seedProduct(products, name, input = {}) {
  await products.openCreateForm();
  await products.fillForm({ name, ...input });
  await products.submitExpectSuccess();
  await products.assertCardVisible(name);
}

async function seedDish(dishes, input) {
  await dishes.openCreateForm();
  await dishes.fillForm(input);
  await dishes.submitExpectSuccess();
  await dishes.assertCardVisible(input.name);
}

test.describe('Тесты UI системы', () => {
  test.describe('Операции CRUD для продуктов', () => {
    const invalidNameCases = [
      { title: 'Пустое имя', value: '' },
      { title: 'Имя длиной 1 символ', value: 'A' },
    ];

    invalidNameCases.forEach(({ title, value }) => {
      test(`Создание продукта - ${title}`, async ({ page }) => {
        const products = new ProductPage(page);
        await products.goto();
        await products.openCreateForm();
        await products.fillForm({ name: value });
        await products.submitExpectValidationError();
        if (value.length > 0) {
          await products.assertCardAbsent(value);
        }
      });
    });

    const invalidNutritionCases = [
      {
        title: 'Отрицательные калории',
        payload: { name: uniqueName('IV'), calories: '-10', proteins: '10', fats: '5', carbohydrates: '3' },
      },
      {
        title: 'Маленькие кбжу',
        payload: { name: uniqueName('IV'), calories: '-0.1', proteins: '-0.1', fats: '-0.1', carbohydrates: '-0.1' },
      },
      {
        title: 'Сумма БЖУ выше 100',
        payload: { name: uniqueName('IV'), calories: '600', proteins: '40', fats: '40', carbohydrates: '30' },
      },
    ];

    invalidNutritionCases.forEach(({ title, payload }) => {
      test(`Создание продукта - ${title}`, async ({ page }) => {
        const products = new ProductPage(page);
        await products.goto();
        await products.openCreateForm();
        await products.fillForm(payload);
        await products.submitExpectValidationError();
        await products.assertCardAbsent(payload.name);
      });
    });

    // Параметризованные тесты для валидных комбинаций КБЖУ: граничные значения
    const validNutritionCases = [
      {
        title: 'Калории 0, белки 0.1, жиры 0.1, углеводы 0',
        payload: { name: uniqueName('VN'), calories: '0', proteins: '0.1', fats: '0.1', carbohydrates: '0' },
      },
      {
        title: 'Калории 0.1, белки 0, жиры 0, углеводы 0.1',
        payload: { name: uniqueName('VN'), calories: '0.1', proteins: '0', fats: '0', carbohydrates: '0.1' },
      },
      {
        title: 'Калории 100, белки 0, жиры 0, углеводы 0',
        payload: { name: uniqueName('VN'), calories: '100', proteins: '0', fats: '0', carbohydrates: '0' },
      },
      {
        title: 'Калории 0, белки 30, жиры 30, углеводы 30',
        payload: { name: uniqueName('VN'), calories: '300', proteins: '30', fats: '30', carbohydrates: '30' },
      },
      {
        title: 'Все значения 0.1',
        payload: { name: uniqueName('VN'), calories: '0.1', proteins: '0.1', fats: '0.1', carbohydrates: '0.1' },
      },
    ];

    validNutritionCases.forEach(({ title, payload }) => {
      test(`Создание продукта - валидные КБЖУ: ${title}`, async ({ page }) => {
        const products = new ProductPage(page);
        await products.goto();
        await products.openCreateForm();
        await products.fillForm({ ...payload, category: 'Овощи' });
        await products.submitExpectSuccess();
        await products.assertCardVisible(payload.name);
      });
    });

    test('Создание продукта - валидные данные', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();
      const name = uniqueName('TP');
      await products.openCreateForm();
      await products.fillForm({
        name,
        calories: '120',
        proteins: '10.1',
        fats: '5.1',
        carbohydrates: '10',
        category: 'Овощи',
        cookingRequirement: 'Готовый_к_употреблению',
      });
      await products.submitExpectSuccess();
      await products.assertCardVisible(name);
    });

    test('Создание продукта - минимальная допустимая длина имени', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();
      await products.openCreateForm();
      await products.fillForm({ name: 'AB' });
      await products.submitExpectSuccess();
      await products.assertCardVisible('AB');
    });

    test('Обновление продукта - изменение названия', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();

      const originalName = uniqueName('UP');
      await seedProduct(products, originalName, { category: 'Овощи' });

      const updatedName = uniqueName('UPD');
      await products.openEdit(originalName);
      await products.fillForm({ name: updatedName });
      await products.submitExpectSuccess();

      await products.assertCardVisible(updatedName);
      await products.assertCardAbsent(originalName);
    });

    test('Удаление продукта', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();

      const name = uniqueName('DL');
      await seedProduct(products, name, { category: 'Овощи' });

      await products.delete(name);
      await products.assertCardAbsent(name);
    });

    test('Удаление продукта, который используется в блюде', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DPU');
      await seedProduct(products, productName, { category: 'Овощи' });

      // Создаём блюдо, чтобы продукт стал зависимым и удаление показало предупреждение.
      await dishes.openSection();
      const dishName = uniqueName('DPUD');
      await seedDish(dishes, {
        name: dishName,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });

      await products.openSection();

      const dialogMessages = [];
      page.on('dialog', async (dialog) => {
        dialogMessages.push(dialog.message());
        await dialog.accept();
      });

      // При удалении ожидаем confirm и затем alert с текстом о блюде, где используется продукт.
      await products.cardByName(productName).getByTestId('product-delete').evaluate((button) => button.click());

      await expect.poll(() => dialogMessages.length).toBe(2);
      expect(dialogMessages[0]).toContain('удалить продукт');
      expect(dialogMessages[1]).toContain('используется в блюдах');
      expect(dialogMessages[1]).toContain(dishName);

      await products.assertCardVisible(productName);
    });

    test('Поиск продукта по имени: только один результат', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();

      const target = uniqueName('SR');
      const other = uniqueName('OT');

      await seedProduct(products, target, { category: 'Овощи' });
      await seedProduct(products, other, { category: 'Мясной' });

      await products.filterBySearch(target);
      await products.assertCardVisible(target);
      await expect(products.visibleCards()).toHaveCount(1);
      await products.assertCardAbsent(other);
    });

    test('Фильтр продуктов по категории: только подходящие записи', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();

      const target = uniqueName('CT');
      const other = uniqueName('CA');

      await seedProduct(products, target, { category: 'Овощи' });
      await seedProduct(products, other, { category: 'Мясной' });

      await products.filterBySearch(target);
      await products.filterByCategory('Овощи');
      await products.assertCardVisible(target);
      await expect(products.visibleCards()).toHaveCount(1);
      await products.assertCardAbsent(other);
    });

    test('Фильтр продуктов по флагу vegan: только подходящие записи', async ({ page }) => {
      const products = new ProductPage(page);
      await products.goto();

      const target = uniqueName('VG');
      const other = uniqueName('NV');

      await seedProduct(products, target, {
        category: 'Овощи',
        vegan: true,
        calories: '110',
        proteins: '5',
        fats: '1',
        carbohydrates: '20',
      });
      await seedProduct(products, other, {
        category: 'Овощи',
        calories: '120',
        proteins: '10',
        fats: '5',
        carbohydrates: '3',
      });

      await products.filterBySearch(target);
      await products.filterByVegan();
      await products.assertCardVisible(target);
      await expect(products.visibleCards()).toHaveCount(1);
      await products.assertCardAbsent(other);
    });
  });

  test.describe('Операции для блюд', () => {
    test('Создание блюда с одним ингредиентом', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DP');
      await seedProduct(products, productName, {
        category: 'Овощи',
        calories: '120',
        proteins: '10',
        fats: '5',
        carbohydrates: '3',
      });

      await dishes.openSection();
      const dishName = uniqueName('DS');
      await seedDish(dishes, {
        name: dishName,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });
    });

    test('Создание блюда - размер порции равен 0', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DP');
      await seedProduct(products, productName, { category: 'Овощи' });

      await dishes.openSection();
      await dishes.openCreateForm();
      const dishName = uniqueName('DZ');
      await dishes.fillForm({
        name: dishName,
        category: 'Салат',
        portionSize: '0',
        quantity: '100',
        productOptionLabel: productName,
      });
      await dishes.submitExpectValidationError();
      await dishes.assertCardAbsent(dishName);
    });

    test('Обновление блюда - изменение названия', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DP');
      await seedProduct(products, productName, { category: 'Овощи' });

      await dishes.openSection();
      const originalName = uniqueName('UD');
      await seedDish(dishes, {
        name: originalName,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });

      const updatedName = uniqueName('UDP');
      await dishes.openEdit(originalName);
      await dishes.fillForm({
        name: updatedName,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });
      await dishes.submitExpectSuccess();

      await dishes.assertCardVisible(updatedName);
      await dishes.assertCardAbsent(originalName);
    });

    test('Удаление блюда', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DP');
      await seedProduct(products, productName, { category: 'Овощи' });

      await dishes.openSection();
      const dishName = uniqueName('DD');
      await seedDish(dishes, {
        name: dishName,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });

      await dishes.delete(dishName);
      await dishes.assertCardAbsent(dishName);
    });

    test('Поиск блюда по имени: только один результат', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DP');
      await seedProduct(products, productName, { category: 'Овощи' });

      await dishes.openSection();
      const target = uniqueName('DSR');
      const other = uniqueName('DSO');

      await seedDish(dishes, {
        name: target,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });
      await seedDish(dishes, {
        name: other,
        category: 'Первое',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });

      await dishes.filterBySearch(target);
      await dishes.assertCardVisible(target);
      await expect(dishes.visibleCards()).toHaveCount(1);
      await dishes.assertCardAbsent(other);
    });

    test('Фильтр блюд по категории: только подходящие записи', async ({ page }) => {
      const products = new ProductPage(page);
      const dishes = new DishPage(page);

      await products.goto();

      const productName = uniqueName('DP');
      await seedProduct(products, productName, { category: 'Овощи' });

      await dishes.openSection();
      const dishName = uniqueName('DCF');
      await seedDish(dishes, {
        name: dishName,
        category: 'Салат',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });
      const other = uniqueName('DCO');
      await seedDish(dishes, {
        name: other,
        category: 'Первое',
        portionSize: '150',
        quantity: '150',
        productOptionLabel: productName,
      });

      await dishes.filterBySearch(dishName);
      await dishes.filterByCategory('Салат');
      await dishes.assertCardVisible(dishName);
      await expect(dishes.visibleCards()).toHaveCount(1);
      await dishes.assertCardAbsent(other);
    });
  });
});