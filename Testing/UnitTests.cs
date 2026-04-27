// using Xunit;
// using Testing.Models;
// using Testing.Services;

// namespace Testing.Tests
// {
// 	public  class UnitTests
// 	{
// 		// Проверяет ошибку при null-словаре продуктов.
// 		[Fact]
// 		public void AutoCalculateNutrition_NullProducts_Throws()
// 		{
// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 100 }
// 			};

// 			var ex = Assert.Throws<ArgumentException>(() =>
// 				DishService.AutoCalculateNutrition(ingredients, 100, null));

// 			Assert.Equal("Список продуктов не может быть null", ex.Message);
// 		}

// 		// Проверяет ошибку при пустом списке ингредиентов.
// 		[Fact]
// 		public void AutoCalculateNutrition_EmptyIngredients_Throws()
// 		{
// 			var products = CreateSingleProduct();

// 			var ex = Assert.Throws<ArgumentException>(() =>
// 				DishService.AutoCalculateNutrition(Array.Empty<ProductIngredient>(), 100, products));

// 			Assert.Equal("Состав не может быть пустым", ex.Message);
// 		}

// 		// Проверяет, что нулевая и отрицательная порция отклоняются с ошибкой.
// 		[Theory]
// 		[InlineData(0)]
// 		[InlineData(-0.1)]
// 		public void AutoCalculateNutrition_InvalidPortionSize_Throws(double portionSize)
// 		{
// 			var products = CreateSingleProduct();

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 10 }
// 			};

// 			var ex = Assert.Throws<ArgumentException>(() =>
// 				DishService.AutoCalculateNutrition(ingredients, portionSize, products));

// 			Assert.Equal("Размер порции должен быть больше нуля", ex.Message);
// 		}

// 		// Проверяет, что нулевая и отрицательная граммовка ингредиента отклоняются.
// 		[Theory]
// 		[InlineData(0)]
// 		[InlineData(-0.1)]
// 		public void AutoCalculateNutrition_InvalidIngredientQuantity_Throws(double quantity)
// 		{
// 			var products = CreateSingleProduct();

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = quantity }
// 			};

// 			var ex = Assert.Throws<ArgumentException>(() =>
// 				DishService.AutoCalculateNutrition(ingredients, 100, products));

// 			Assert.Equal("Граммовка каждого продукта должно быть больше нуля", ex.Message);
// 		}

// 		// Проверяет ошибку, если продукт не найден в словаре продуктов.
// 		[Fact]
// 		public void AutoCalculateNutrition_MissingProduct_Throws()
// 		{
// 			var products = CreateSingleProduct();

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 999, Quantity = 100 }
// 			};

// 			var ex = Assert.Throws<ArgumentException>(() =>
// 				DishService.AutoCalculateNutrition(ingredients, 100, products));

// 			Assert.Equal("Продукт с ID 999 не найден", ex.Message);
// 		}

// 		// Проверяет расчет КБЖУ при очень маленькой граммовке ингредиента и порции.
// 		[Fact]
// 		public void AutoCalculateNutrition_WithTinyIngredientQuantityAndPortion_ReturnsScaledValues()
// 		{
// 			var products = new Dictionary<int, Product>
// 			{
// 				{ 1, CreateProduct(1, 500, 20, 10, 30) }
// 			};

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 0.1 }
// 			};

// 			var result = DishService.AutoCalculateNutrition(ingredients, 0.1, products);

// 			Assert.Equal(0.1, result.PortionSize, 2);
// 			Assert.Equal(0.5, result.Calories, 2);
// 			Assert.Equal(0.02, result.Proteins, 2);
// 			Assert.Equal(0.01, result.Fats, 2);
// 			Assert.Equal(0.03, result.Carbs, 2);
// 		}

// 		// Проверяет расчет КБЖУ для блюда из двух ингредиентов.
// 		[Fact]
// 		public void AutoCalculateNutrition_WithTwoIngredients_ReturnsExpectedTotals()
// 		{
// 			var products = new Dictionary<int, Product>
// 			{
// 				{ 1, CreateProduct(1, 200, 10, 5, 20) },
// 				{ 2, CreateProduct(2, 100, 4, 2, 6) }
// 			};

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 150 },
// 				new ProductIngredient { ProductId = 2, Quantity = 50 }
// 			};

// 			var result = DishService.AutoCalculateNutrition(ingredients, 200, products);

// 			Assert.Equal(200, result.PortionSize);
// 			Assert.Equal(350, result.Calories, 2);
// 			Assert.Equal(17, result.Proteins, 2);
// 			Assert.Equal(8.5, result.Fats, 2);
// 			Assert.Equal(33, result.Carbs, 2);
// 		}

// 		// Проверяет расчет и округление КБЖУ для двух ингредиентов с периодичными дробными итоговыми значениями.
// 		[Fact]
// 		public void AutoCalculateNutrition_WithTwoIngredientsAndFractionalTotals_ReturnsRoundedTotals()
// 		{
// 			var products = new Dictionary<int, Product>
// 			{
// 				{ 1, CreateProduct(1, 101, 10, 5, 20) },
// 				{ 2, CreateProduct(2, 250, 12, 8, 30) }
// 			};

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 33 },
// 				new ProductIngredient { ProductId = 2, Quantity = 40 }
// 			};

// 			var result = DishService.AutoCalculateNutrition(ingredients, 73, products);

// 			Assert.Equal(73, result.PortionSize);
// 			Assert.Equal(133.33, result.Calories, 2);
// 			Assert.Equal(8.1, result.Proteins, 2);
// 			Assert.Equal(4.85, result.Fats, 2);
// 			Assert.Equal(18.6, result.Carbs, 2);
// 		}

// 		// Проверяет расчет КБЖУ при очень большом размере порции.
// 		[Fact]
// 		public void AutoCalculateNutrition_WithLargePortionSize_ReturnsExpectedTotals()
// 		{
// 			var products = CreateSingleProduct();

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 100 }
// 			};

// 			var result = DishService.AutoCalculateNutrition(ingredients, 100000, products);

// 			Assert.Equal(100000, result.PortionSize);
// 			Assert.Equal(100, result.Calories);
// 			Assert.Equal(10, result.Proteins);
// 			Assert.Equal(5, result.Fats);
// 			Assert.Equal(20, result.Carbs);
// 		}

// 		// Проверяет расчет КБЖУ при очень большой граммовке ингредиента.
// 		[Fact]
// 		public void AutoCalculateNutrition_WithLargeIngredientQuantity_ReturnsExpectedTotals()
// 		{
// 			var products = new Dictionary<int, Product>
// 			{
// 				{ 1, CreateProduct(1, 100, 10, 5, 20) }
// 			};

// 			var ingredients = new List<ProductIngredient>
// 			{
// 				new ProductIngredient { ProductId = 1, Quantity = 100000 }
// 			};

// 			var result = DishService.AutoCalculateNutrition(ingredients, 100000, products);

// 			Assert.Equal(100000, result.PortionSize);
// 			Assert.Equal(100000, result.Calories);
// 			Assert.Equal(10000, result.Proteins);
// 			Assert.Equal(5000, result.Fats);
// 			Assert.Equal(20000, result.Carbs);
// 		}


// 		private Dictionary<int, Product> CreateSingleProduct()
// 		{
// 			return new Dictionary<int, Product>
// 			{
// 				{
// 					1,
// 					CreateProduct(1, 100, 10, 5, 20)
// 				}
// 			};
// 		}

// 		private static Product CreateProduct(int id, double calories, double proteins, double fats, double carbs)
// 		{
// 			return new Product
// 			{
// 				Id = id,
// 				Name = $"Product {id}",
// 				Calories = calories,
// 				Proteins = proteins,
// 				Fats = fats,
// 				Carbs = carbs,
// 				Photos = new List<string>(),
// 				Category = ProductCategory.Мясной,
// 				Cooking = CookingRequirement.Готовый_к_употреблению
// 			};
// 		}
// 	}
// }