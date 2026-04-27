using System.Net;
using System.Net.Http.Json;
using System.Runtime.InteropServices;
using System.Text.Json;
using System.Text.Json.Serialization;
using Testing.Models;
using Xunit;

namespace Testing.Tests;

public partial class IntegrationTests : IClassFixture<IntegrationTestsFixture>
{
    private static readonly List<int> CreatedProductIds = new();
    private static readonly List<int> CreatedDishIds = new();

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        Converters = { new JsonStringEnumConverter() }
    };

    private readonly HttpClient _client;

    public IntegrationTests(IntegrationTestsFixture fixture)
    {
        _client = fixture.HttpClient;
    }

    internal static void TrackCreatedProductId(int id)
    {
        if (id <= 0 || CreatedProductIds.Contains(id))
        {
            return;
        }

        CreatedProductIds.Add(id);
    }

    internal static void TrackCreatedDishId(int id)
    {
        if (id <= 0 || CreatedDishIds.Contains(id))
        {
            return;
        }

        CreatedDishIds.Add(id);
    }

    internal static async Task CleanupCreatedEntitiesAsync(HttpClient client)
    {
        var dishIds = CreatedDishIds.ToArray();
        var productIds = CreatedProductIds.ToArray();

        CreatedDishIds.Clear();
        CreatedProductIds.Clear();

        foreach (var dishId in dishIds)
        {
            await client.DeleteAsync($"/api/dishes/{dishId}");
        }

        foreach (var productId in productIds)
        {
            await client.DeleteAsync($"/api/products/{productId}");
        }
    }

    // Проверяет, что получение продукта по невалидному id возвращает 404
    [Theory]
    [InlineData("/api/products/999999")]
    [InlineData("/api/products/-1")]
    public async Task Get_Product_ByInvalidId_ReturnsNotFound(string endpoint)
    {
        var response = await _client.GetAsync(endpoint);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // Проверяет, что получение продукта по id возвращает корректное тело ответа
    [Fact]
    public async Task Get_Product_ById_ReturnsCorrectBody()
    {
        var createRequest = new Product
        {
            Name = "ById",
            Photos = new List<string>(),
            Calories = 210,
            Proteins = 20,
            Fats = 5,
            Carbs = 30,
            Category = ProductCategory.Мясной,
            Cooking = CookingRequirement.Полуфабрикат,
            Flags = ProductFlags.Без_глютена
        };

        var createResponse = await _client.PostAsJsonAsync("/api/products", createRequest);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);

        Assert.NotNull(created);
        TrackCreatedProductId(created!.Id);

        var response = await _client.GetAsync($"/api/products/{created!.Id}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedProductId(body!.Id);
        Assert.Equal(created.Id, body!.Id);
        Assert.Equal(createRequest.Name, body.Name);
        Assert.Equal(createRequest.Calories, body.Calories, 2);
        Assert.Equal(createRequest.Proteins, body.Proteins, 2);
        Assert.Equal(createRequest.Fats, body.Fats, 2);
        Assert.Equal(createRequest.Carbs, body.Carbs, 2);
        Assert.Equal(createRequest.Category, body.Category);
        Assert.Equal(createRequest.Cooking, body.Cooking);
        Assert.Equal(createRequest.Flags, body.Flags);
    }

    // Проверяет, что фильтр по категории Овощ возвращает только продукты нужной категории
    [Fact]
    public async Task Get_Products_WithCategoryFilter_ReturnsOnlyMatchingCategory()
    {
        var vegetableResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Овощ",
            Photos = new List<string>(),
            Calories = 120,
            Proteins = 5,
            Fats = 1,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, vegetableResponse.StatusCode);
        var vegetable = await vegetableResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(vegetable);
        TrackCreatedProductId(vegetable.Id);

        var meatResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Мясо",
            Photos = new List<string>(),
            Calories = 220,
            Proteins = 20,
            Fats = 12,
            Carbs = 1,
            Category = ProductCategory.Мясной,
            Cooking = CookingRequirement.Требует_приготовления,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, meatResponse.StatusCode);
        var meat = await meatResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(meat);
        TrackCreatedProductId(meat!.Id);

        var response = await _client.GetAsync($"/api/products?category={ProductCategory.Овощи}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<List<Product>>(JsonOptions);
        Assert.NotNull(body);

        var containsVegetable = body!.Any(x => x.Id == vegetable.Id);
        var containsMeat = body.Any(x => x.Id == meat.Id);

        Assert.True(containsVegetable);
        Assert.False(containsMeat);
    }

    // Проверяет, что фильтр по флагу Веган возвращает только продукты с нужным флагом.
    [Fact]
    public async Task Get_Products_WithFlagsFilter_ReturnsOnlyMatchingFlags()
    {
        var flaggedResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Веган",
            Photos = new List<string>(),
            Calories = 140,
            Proteins = 14,
            Fats = 4,
            Carbs = 10,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.Веган
        });
        Assert.Equal(HttpStatusCode.Created, flaggedResponse.StatusCode);
        var flagged = await flaggedResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(flagged);
        TrackCreatedProductId(flagged!.Id);

        var plainResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Обычный",
            Photos = new List<string>(),
            Calories = 150,
            Proteins = 15,
            Fats = 5,
            Carbs = 12,
            Category = ProductCategory.Мясной,
            Cooking = CookingRequirement.Требует_приготовления,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, plainResponse.StatusCode);
        var plain = await plainResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(plain);
        TrackCreatedProductId(plain!.Id);

        var response = await _client.GetAsync($"/api/products?flags={ProductFlags.Веган}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<List<Product>>(JsonOptions);
        Assert.NotNull(body);

        var containsFlagged = body!.Any(x => x.Id == flagged.Id);
        var containsPlain = body.Any(x => x.Id == plain.Id);

        Assert.True(containsFlagged);
        Assert.False(containsPlain);
    }

    // Проверяет, что фильтр поиска по названию возвращает только подходящий продукт.
    [Fact]
    public async Task Get_Products_WithSearchFilter_ReturnsOnlyMatchingProduct()
    {
        var targetResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Целевойррр",
            Photos = new List<string>(),
            Calories = 130,
            Proteins = 13,
            Fats = 3,
            Carbs = 11,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, targetResponse.StatusCode);
        var target = await targetResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(target);
        TrackCreatedProductId(target!.Id);

        var otherResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "ВВв",
            Photos = new List<string>(),
            Calories = 210,
            Proteins = 20,
            Fats = 5,
            Carbs = 7,
            Category = ProductCategory.Мясной,
            Cooking = CookingRequirement.Требует_приготовления,
            Flags = ProductFlags.None
        });


        Assert.Equal(HttpStatusCode.Created, otherResponse.StatusCode);
        var other = await otherResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(other);
        TrackCreatedProductId(other!.Id);

        var response = await _client.GetAsync("/api/products?search=Целевой");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<List<Product>>(JsonOptions);
        Assert.NotNull(body);

        var containsTarget = body!.Any(x => x.Id == target.Id);
        var containsOther = body.Any(x => x.Id == other.Id);

        Assert.True(containsTarget);
        Assert.False(containsOther);
    }

    // Проверяет, что создание продукта с некорректными значениями КБЖУ возвращает 400
    [Theory]
    [InlineData(100, 40, 40, 30)]
    [InlineData(-10, 10, 10, 10)]
    [InlineData(10, -10, 10, 10)]
    [InlineData(10, 10, -10, 10)]
    [InlineData(10, 10, 10, -10)]
    [InlineData(-0.1, -0.1, -0.1, -0.1)]
    public async Task Post_Product_WithInvalidData_ReturnsBadRequest(
        double calories,
        double proteins,
        double fats,
        double carbs)
    {
        var request = new Product
        {
            Name = "Invalid",
            Photos = new List<string>(),
            Calories = calories,
            Proteins = proteins,
            Fats = fats,
            Carbs = carbs,
            Composition = "Invalid",
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var response = await _client.PostAsJsonAsync("/api/products", request);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что слишком короткое имя продукта отклоняется с 400
    [Fact]
    public async Task Post_Product_WithTooShortName_ReturnsBadRequest()
    {
        var request = new Product
        {
            Name = "A",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var response = await _client.PostAsJsonAsync("/api/products", request);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что имя длиной больше либо равной 2 символам принимается
    [Fact]
    public async Task Post_Product_WithNameLengthTwo_ReturnsCreated()
    {
        var request = new Product
        {
            Name = "AB",
            Photos = new List<string>(),
            Calories = 90,
            Proteins = 9,
            Fats = 4,
            Carbs = 12,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.Веган
        };

        var response = await _client.PostAsJsonAsync("/api/products", request);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedProductId(body!.Id);
        Assert.Equal(request.Name, body!.Name);
    }

     // Проверяет, что создание продукта на допустимых значениях возвращает 201
    [Theory]
    [InlineData(0, 0, 0, 0)]
    [InlineData(1000, 0, 0, 0)]
    [InlineData(500, 100, 0, 0)]
    [InlineData(0.1, 0.1, 0.1, 0.1)]
    public async Task Post_Product_WithBoundaryValues_ReturnsCreated(
        double calories,
        double proteins,
        double fats,
        double carbs)
    {
        var request = new Product
        {
            Name = "valid",
            Photos = new List<string>(),
            Calories = calories,
            Proteins = proteins,
            Fats = fats,
            Carbs = carbs,
            Category = ProductCategory.Крупы,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.Без_сахара
        };

        var response = await _client.PostAsJsonAsync("/api/products", request);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedProductId(body!.Id);
        Assert.True(body!.Id > 0);
        Assert.Equal(request.Name, body.Name);
        Assert.Equal(request.Calories, body.Calories, 2);
        Assert.Equal(request.Proteins, body.Proteins, 2);
        Assert.Equal(request.Fats, body.Fats, 2);
        Assert.Equal(request.Carbs, body.Carbs, 2);
        Assert.Equal(request.Category, body.Category);
        Assert.Equal(request.Cooking, body.Cooking);
        Assert.Equal(request.Flags, body.Flags);
    }


    // Проверяет, что обновление несуществующего продукта возвращает 404
    [Fact]
    public async Task Put_Product_WithInvalidId_ReturnsNotFound()
    {
        var request = new Product
        {
            Name = "aaaa",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var response = await _client.PutAsJsonAsync("/api/products/999999", request);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // Проверяет, что удаление продукта по невалидному id возвращает 404
    [Theory]
    [InlineData("/api/products/999999")]
    [InlineData("/api/products/-1")]
    public async Task Delete_Product_ByInvalidId_ReturnsNotFound(string endpoint)
    {
        var response = await _client.DeleteAsync(endpoint);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }



    // Проверяет, что обновление продукта проходит и сохраняется в БД
    [Fact]
    public async Task Put_Product_WithBoundaryValues_ReturnsNoContentAndPersistsUpdate()
    {
        var createRequest = new Product
        {
            Name = "Old",
            Photos = new List<string>(),
            Calories = 120,
            Proteins = 12,
            Fats = 3,
            Carbs = 10,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var createResponse = await _client.PostAsJsonAsync("/api/products", createRequest);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(created);
        TrackCreatedProductId(created!.Id);

        var updateRequest = new Product
        {
            Name = "Updated",
            Photos = new List<string>(),
            Calories = 1000,
            Proteins = 100,
            Fats = 0,
            Carbs = 0,
            Category = ProductCategory.Сладости,
            Cooking = CookingRequirement.Требует_приготовления,
            Flags = ProductFlags.Веган | ProductFlags.Без_глютена
        };

        var updateResponse = await _client.PutAsJsonAsync($"/api/products/{created!.Id}", updateRequest);
        Assert.Equal(HttpStatusCode.NoContent, updateResponse.StatusCode);

        var getResponse = await _client.GetAsync($"/api/products/{created.Id}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);

        var body = await getResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedProductId(body!.Id);
        Assert.Equal(updateRequest.Name, body!.Name);
        Assert.Equal(updateRequest.Calories, body.Calories, 2);
        Assert.Equal(updateRequest.Proteins, body.Proteins, 2);
        Assert.Equal(updateRequest.Fats, body.Fats, 2);
        Assert.Equal(updateRequest.Carbs, body.Carbs, 2);
        Assert.Equal(updateRequest.Category, body.Category);
        Assert.Equal(updateRequest.Cooking, body.Cooking);
        Assert.Equal(updateRequest.Flags, body.Flags);
    }

    // Проверяет, что слишком короткое имя при обновлении отклоняется с 400
    [Fact]
    public async Task Put_Product_WithTooShortName_ReturnsBadRequest()
    {
        var createResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "sasasa",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(created);
        TrackCreatedProductId(created!.Id);

        var updateRequest = new Product
        {
            Name = "X",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var updateResponse = await _client.PutAsJsonAsync($"/api/products/{created!.Id}", updateRequest);
        Assert.Equal(HttpStatusCode.BadRequest, updateResponse.StatusCode);
    }


    // Проверяет, что удаление продукта работает и после удаления он больше не находится
    [Fact]
    public async Task Delete_Product_ReturnsNoContentAndThenNotFound()
    {
        var request = new Product
        {
            Name = "Delete",
            Photos = new List<string>(),
            Calories = 130,
            Proteins = 13,
            Fats = 4,
            Carbs = 10,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        };

        var createResponse = await _client.PostAsJsonAsync("/api/products", request);
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);

        var created = await createResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(created);
        TrackCreatedProductId(created!.Id);

        var deleteResponse = await _client.DeleteAsync($"/api/products/{created!.Id}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        var getDeletedResponse = await _client.GetAsync($"/api/products/{created.Id}");
        Assert.Equal(HttpStatusCode.NotFound, getDeletedResponse.StatusCode);
    }
}

public sealed class IntegrationTestsFixture : IDisposable
{
    internal HttpClient HttpClient { get; }

    public IntegrationTestsFixture()
    {
        HttpClient = new HttpClient
        {
            BaseAddress = new Uri("http://localhost:5189")
        };
    }

    public void Dispose()
    {
        IntegrationTests.CleanupCreatedEntitiesAsync(HttpClient).GetAwaiter().GetResult();
        HttpClient.Dispose();
    }
}




