using System.Net;
using System.Net.Http.Json;
using Testing.Models;
using Xunit;

namespace Testing.Tests;

public partial class IntegrationTests : IClassFixture<IntegrationTestsFixture>
{
    // Проверяет автоматический расчет КБЖУ для блюда из нескольких ингредиентов.
    [Fact]
    public async Task Calculate_Nutrition_AutoCalculation_WithMultipleIngredients_ReturnsExpectedTotals()
    {
        var first = new Product
        {
            Name = "Куриная грудка",
            Photos = new List<string>(),
            Calories = 200,
            Proteins = 20,
            Fats = 10,
            Carbs = 40,
            Composition = "Куриная грудка",
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var second = new Product
        {
            Name = "Томат",
            Photos = new List<string>(),
            Calories = 80,
            Proteins = 8,
            Fats = 4,
            Carbs = 16,
            Composition = "Томат",
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var firstCreateResponse = await _client.PostAsJsonAsync("/api/products", first);
        Assert.Equal(HttpStatusCode.Created, firstCreateResponse.StatusCode);
        var firstProduct = await firstCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(firstProduct);
        TrackCreatedProductId(firstProduct!.Id);

        var secondCreateResponse = await _client.PostAsJsonAsync("/api/products", second);
        Assert.Equal(HttpStatusCode.Created, secondCreateResponse.StatusCode);
        var secondProduct = await secondCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(secondProduct);
        TrackCreatedProductId(secondProduct!.Id);

        var request = new NutritionCalculationRequest
        {
            Ingredients =
            [
                new ProductIngredient { ProductId = firstProduct!.Id, Quantity = 100 },
                new ProductIngredient { ProductId = secondProduct!.Id, Quantity = 50 }
            ],
            PortionSize = 75
        };

        var response = await _client.PostAsJsonAsync("/api/dishes/calculate-nutrition", request);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<NutritionInfo>(JsonOptions);
        Assert.NotNull(body);
        Assert.Equal(75, body!.PortionSize);
        Assert.Equal(240, body.Calories, 2);
        Assert.Equal(24, body.Proteins, 2);
        Assert.Equal(12, body.Fats, 2);
        Assert.Equal(48, body.Carbs, 2);
    }

    // Проверяет, что пустой список ингредиентов и null-список возвращают 400.
    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Calculate_Nutrition_WithEmptyIngredients_ReturnsBadRequest(bool useNullIngredients)
    {
        var request = new NutritionCalculationRequest
        {
            Ingredients = useNullIngredients ? null! : [],
            PortionSize = 50
        };

        var response = await _client.PostAsJsonAsync("/api/dishes/calculate-nutrition", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что нулевая и отрицательная порция отклоняются с 400.
    [Theory]
    [InlineData(0)]
    [InlineData(-0.01)]
    public async Task Calculate_Nutrition_WithInvalidPortionSize_ReturnsBadRequest(double portionSize)
    {
        var createResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Арбуз",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Composition = "Арбуз",
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var product = await createResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var request = new NutritionCalculationRequest
        {
            Ingredients =
            [
                new ProductIngredient { ProductId = product!.Id, Quantity = 50 }
            ],
            PortionSize = portionSize
        };

        var response = await _client.PostAsJsonAsync("/api/dishes/calculate-nutrition", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что нулевая и отрицательная граммовка ингредиента отклоняется с 400.
    [Theory]
    [InlineData(0)]
    [InlineData(-0.01)]
    public async Task Calculate_Nutrition_WithInvalidIngredientQuantity_ReturnsBadRequest(double quantity)
    {
        var createResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Арбуз",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Composition = "Арбуз",
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var product = await createResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var request = new NutritionCalculationRequest
        {
            Ingredients =
            [
                new ProductIngredient { ProductId = product!.Id, Quantity = quantity }
            ],
            PortionSize = 50
        };

        var response = await _client.PostAsJsonAsync("/api/dishes/calculate-nutrition", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что расчет КБЖУ для блюда состоящего из несуществующего продукта возвращает 400.
    [Fact]
    public async Task Calculate_Nutrition_WithMissingProduct_ReturnsBadRequest()
    {
        var request = new NutritionCalculationRequest
        {
            Ingredients =
            [
                new ProductIngredient { ProductId = 999999, Quantity = 50 }
            ],
            PortionSize = 50
        };

        var response = await _client.PostAsJsonAsync("/api/dishes/calculate-nutrition", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    
}




