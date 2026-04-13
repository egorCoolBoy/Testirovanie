using Testing.Models;
using Testing.Services;
using Xunit;

namespace Testing.Tests
{
	public class UnitTests
	{
		// Проверяет базовый корректный расчёт КБЖУ для блюда из двух ингредиентов.
		[Fact]
		public void AutoCalculateNutrition_WithValidInput_ReturnsExpectedResult()
		{
			var products = new Dictionary<int, Product>
			{
				{
					1,
					new Product
					{
						Id = 1,
						Name = "Chicken",
						Photos = new List<string>(),
						Calories = 100,
						Proteins = 10,
						Fats = 5,
						Carbs = 20,
						Category = ProductCategory.Мясной
					}
				},
				{
					2,
					new Product
					{
						Id = 2,
						Name = "Rice",
						Photos = new List<string>(),
						Calories = 250,
						Proteins = 20,
						Fats = 10,
						Carbs = 15,
						Category = ProductCategory.Крупы
					}
				}
			};

			var ingredients = new List<ProductIngredient>
			{
				new ProductIngredient { ProductId = 1, Quantity = 150 },
				new ProductIngredient { ProductId = 2, Quantity = 80 }
			};

			var result = DishService.AutoCalculateNutrition(ingredients, 230, products);

			Assert.Equal(350, result.Calories);
			Assert.Equal(31, result.Proteins);
			Assert.Equal(15.5, result.Fats);
			Assert.Equal(42, result.Carbs);
			Assert.Equal(230, result.PortionSize);
		}

		// Проверяет, что при пустом составе выбрасывается валидационная ошибка.
		[Fact]
		public void AutoCalculateNutrition_WithEmptyIngredients_ThrowsArgumentException()
		{
			var products = new Dictionary<int, Product>
			{
				{
					1,
					new Product
					{
						Id = 1,
						Name = "Chicken",
						Photos = new List<string>(),
						Calories = 100,
						Proteins = 10,
						Fats = 5,
						Carbs = 20,
						Category = ProductCategory.Мясной
					}
				}
			};

			var ingredients = new List<ProductIngredient>();

			var ex = Assert.Throws<ArgumentException>(() => DishService.AutoCalculateNutrition(ingredients, 100, products));
			Assert.Equal("Состав не может быть пустым", ex.Message);
		}

		// Проверяет, что нулевой размер порции считается некорректным значением.
		[Fact]
		public void AutoCalculateNutrition_WithZeroPortionSize_ThrowsArgumentException()
		{
			var products = new Dictionary<int, Product>
			{
				{
					1,
					new Product
					{
						Id = 1,
						Name = "Chicken",
						Photos = new List<string>(),
						Calories = 100,
						Proteins = 10,
						Fats = 5,
						Carbs = 20,
						Category = ProductCategory.Мясной
					}
				}
			};

			var ingredients = new List<ProductIngredient>
			{
				new ProductIngredient { ProductId = 1, Quantity = 100 }
			};

			var ex = Assert.Throws<ArgumentException>(() => DishService.AutoCalculateNutrition(ingredients, 0, products));
			Assert.Equal("Размер порции должен быть больше нуля", ex.Message);
		}

		// Проверяет, что нулевая граммовка ингредиента запрещена.
		[Fact]
		public void AutoCalculateNutrition_WithZeroIngredientQuantity_ThrowsArgumentException()
		{
			var products = new Dictionary<int, Product>
			{
				{
					1,
					new Product
					{
						Id = 1,
						Name = "Chicken",
						Photos = new List<string>(),
						Calories = 100,
						Proteins = 10,
						Fats = 5,
						Carbs = 20,
						Category = ProductCategory.Мясной
					}
				}
			};

			var ingredients = new List<ProductIngredient>
			{
				new ProductIngredient { ProductId = 1, Quantity = 0 }
			};

			var ex = Assert.Throws<ArgumentException>(() => DishService.AutoCalculateNutrition(ingredients, 100, products));
			Assert.Equal("Количество каждого продукта должно быть больше нуля", ex.Message);
		}

		// Проверяет ошибку, если ингредиент ссылается на отсутствующий продукт.
		[Fact]
		public void AutoCalculateNutrition_WithMissingProduct_ThrowsArgumentException()
		{
			var products = new Dictionary<int, Product>();

			var ingredients = new List<ProductIngredient>
			{
				new ProductIngredient { ProductId = 999, Quantity = 50 }
			};

			var ex = Assert.Throws<ArgumentException>(() => DishService.AutoCalculateNutrition(ingredients, 100, products));
			Assert.Equal("Продукт с ID 999 не найден", ex.Message);
		}

		// Проверяет граничные значения и округление результатов до двух знаков.
		[Fact]
		public void AutoCalculateNutrition_WithBoundaryValues_ReturnsRoundedResult()
		{
			var products = new Dictionary<int, Product>
			{
				{
					1,
					new Product
					{
						Id = 1,
						Name = "Boundary",
						Photos = new List<string>(),
						Calories = 333.333,
						Proteins = 12.345,
						Fats = 9.999,
						Carbs = 1.111,
						Category = ProductCategory.Крупы
					}
				}
			};

			var ingredients = new List<ProductIngredient>
			{
				new ProductIngredient { ProductId = 1, Quantity = 0.01 }
			};

			var result = DishService.AutoCalculateNutrition(ingredients, 0.01, products);

			Assert.Equal(0.03, result.Calories);
			Assert.Equal(0, result.Proteins);
			Assert.Equal(0, result.Fats);
			Assert.Equal(0, result.Carbs);
			Assert.Equal(0.01, result.PortionSize);
		}
	}
}
