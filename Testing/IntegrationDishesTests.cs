using System.Net;
using System.Net.Http.Json;
using Testing.Models;
using Xunit;

namespace Testing.Tests;

public partial class IntegrationTests : IClassFixture<IntegrationTestsFixture>
{
    // Проверяет, что получение блюда по невалидному id возвращает 404.
    [Theory]
    [InlineData("/api/dishes/999999")]
    [InlineData("/api/dishes/-1")]
    public async Task Get_Dish_ByInvalidId_ReturnsNotFound(string endpoint)
    {
        var response = await _client.GetAsync(endpoint);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

     // Проверяет, что получение блюда по id возвращает корректное тело.
    [Fact]
    public async Task Get_Dish_ById_ReturnsDishBody()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Макароны",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var dishCreateResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "Миска с макаронами",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, dishCreateResponse.StatusCode);
        var dish = await dishCreateResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(dish);

        var response = await _client.GetAsync($"/api/dishes/{dish!.Id}");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedDishId(body!.Id);
        Assert.Equal(dish.Id, body!.Id);
        Assert.Equal(dish.Name, body.Name);
        Assert.Equal(dish.Calories, body.Calories, 2);
        Assert.Equal(dish.Proteins, body.Proteins, 2);
        Assert.Equal(dish.Fats, body.Fats, 2);
        Assert.Equal(dish.Carbs, body.Carbs, 2);
        Assert.Equal(dish.PortionSize, body.PortionSize, 2);
        Assert.Equal(dish.Category, body.Category);
        Assert.Equal(dish.Flags, body.Flags);
        Assert.NotNull(body.Composition);
        Assert.Equal(product!.Id, body.Composition[0].ProductId);
        Assert.Equal(100, body.Composition[0].Quantity, 2);
    }

    // Проверяет, что список блюд возвращается.
    [Fact]
    public async Task Get_Dishes_List_ReturnsDishesBody()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Помидор",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Composition = "Помидор",
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var dishCreateResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "Салат с помидором",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });


        Assert.Equal(HttpStatusCode.Created, dishCreateResponse.StatusCode);
        var dish = await dishCreateResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(dish);
        TrackCreatedDishId(dish!.Id);

        var response = await _client.GetAsync("/api/dishes");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<List<Dish>>(JsonOptions);
        Assert.NotNull(body);
        var item = body!.FirstOrDefault(x => x.Id == dish!.Id);
        Assert.NotNull(item);
        Assert.Equal(dish.Name, item!.Name);
        Assert.Equal(dish.Calories, item.Calories, 2);
        Assert.Equal(dish.Proteins, item.Proteins, 2);
        Assert.Equal(dish.Fats, item.Fats, 2);
        Assert.Equal(dish.Carbs, item.Carbs, 2);
        Assert.Equal(dish.PortionSize, item.PortionSize, 2);
        Assert.Equal(dish.Category, item.Category);
        Assert.Equal(dish.Flags, item.Flags);
        Assert.NotNull(item.Composition);
        Assert.NotEmpty(item.Composition);
        Assert.Equal(product.Id, item.Composition[0].ProductId);
        Assert.Equal(100, item.Composition[0].Quantity, 2);
    }

    // Проверяет, что фильтр по категории возвращает только блюда нужной категории.
    [Fact]
    public async Task Get_Dishes_WithCategoryFilter_ReturnsOnlyMatchingCategory()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "ФильтрБлюдПродукт",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var saladResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "ФильтрБлюдСалат",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, saladResponse.StatusCode);
        var salad = await saladResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(salad);
        TrackCreatedDishId(salad!.Id);

        var secondResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "ФильтрБлюдВторое",
            Photos = new List<string>(),
            Calories = 120,
            Proteins = 11,
            Fats = 6,
            Carbs = 21,
            PortionSize = 120,
            Category = DishCategory.Второе,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, secondResponse.StatusCode);
        var second = await secondResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(second);
        TrackCreatedDishId(second!.Id);

        var response = await _client.GetAsync($"/api/dishes?category={DishCategory.Салат}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<List<Dish>>(JsonOptions);
        Assert.NotNull(body);

        var containsSalad = body!.Any(x => x.Id == salad.Id);
        var containsSecond = body.Any(x => x.Id == second.Id);

        Assert.True(containsSalad);
        Assert.False(containsSecond);
    }


    // Проверяет, что фильтр поиска по названию возвращает только подходящее блюдо.
    [Fact]
    public async Task Get_Dishes_WithSearchFilter_ReturnsOnlyMatchingDish()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "ПоискБлюдПродукт",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var targetResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "ПоискБлюдЦелевое",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, targetResponse.StatusCode);
        var target = await targetResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(target);
        TrackCreatedDishId(target!.Id);

        var otherResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "ПоискБлюдФон",
            Photos = new List<string>(),
            Calories = 115,
            Proteins = 11,
            Fats = 5,
            Carbs = 21,
            PortionSize = 100,
            Category = DishCategory.Второе,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, otherResponse.StatusCode);
        var other = await otherResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(other);
        TrackCreatedDishId(other!.Id);

        var response = await _client.GetAsync("/api/dishes?search=Целевое");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<List<Dish>>(JsonOptions);
        Assert.NotNull(body);

        var containsTarget = body!.Any(x => x.Id == target.Id);
        var containsOther = body.Any(x => x.Id == other.Id);

        Assert.True(containsTarget);
        Assert.False(containsOther);
    }

   

    // Проверяет создание блюда на допустимых значениях КБЖУ.
    [Theory]
    [InlineData(0.1, 0.1, 0.1, 0.1)]
    [InlineData(0, 0, 0, 0.1)]
    [InlineData(100, 20, 10, 10)]
    public async Task Post_Dish_ReturnsCreatedBody(double calories, double proteins, double fats, double carbs)
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Яйцо",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var request = new Dish
        {
            Name = "Яичный перекус",
            Photos = new List<string> { "https://cdn.test/yaychnyj-perekus.png" },
            Calories = calories,
            Proteins = proteins,
            Fats = fats,
            Carbs = carbs,
            PortionSize = 120,
            Category = DishCategory.Перекус,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 120 }
            ]
        };

        var response = await _client.PostAsJsonAsync("/api/dishes", request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedDishId(body!.Id);
        Assert.True(body!.Id > 0);
        Assert.Equal(request.Name, body.Name);
        Assert.Equal(request.Calories, body.Calories, 2);
        Assert.Equal(request.Proteins, body.Proteins, 2);
        Assert.Equal(request.Fats, body.Fats, 2);
        Assert.Equal(request.Carbs, body.Carbs, 2);
        Assert.Equal(request.PortionSize, body.PortionSize, 2);
        Assert.Equal(request.Category, body.Category);
        Assert.Equal(request.Flags, body.Flags);
        Assert.NotEmpty(body.Composition);
        Assert.Equal(product.Id, body.Composition[0].ProductId);
        Assert.Equal(120, body.Composition[0].Quantity, 2);
    }

    // Проверяет, что блюдо с пустым составом отклоняется с 400.
    [Fact]
    public async Task Post_Dish_WithEmptyComposition_ReturnsBadRequest()
    {
        var request = new Dish
        {
            Name = "Некорректное блюдо",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition = []
        };

        var response = await _client.PostAsJsonAsync("/api/dishes", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что слишком короткое имя блюда отклоняется с 400.
    [Fact]
    public async Task Post_Dish_WithTooShortName_ReturnsBadRequest()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "aasas",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var response = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "X",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что слишком короткое имя при обновлении блюда отклоняется с 400.
    [Fact]
    public async Task Put_Dish_WithTooShortName_ReturnsBadRequest()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "updateshort",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var dishCreateResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "DishForShortUpdate",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, dishCreateResponse.StatusCode);
        var dish = await dishCreateResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(dish);
        TrackCreatedDishId(dish!.Id);

        var response = await _client.PutAsJsonAsync($"/api/dishes/{dish!.Id}", new Dish
        {
            Name = "X",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что блюдо с неизвестным продуктом в составе отклоняется с 400.
    [Fact]
    public async Task Post_Dish_WithUnknownProduct_ReturnsBadRequest()
    {
        var response = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "notfound",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = 999999, Quantity = 100 }
            ]
        });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }


    // Проверяет, что обновление блюда возвращает актуальные значения в ответе.
    [Fact]
    public async Task Put_Dish_ReturnsUpdatedBody()
    {
        var firstProductCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Картофель",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, firstProductCreateResponse.StatusCode);
        var firstProduct = await firstProductCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(firstProduct);
        TrackCreatedProductId(firstProduct!.Id);

        var secondProductCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Сыр",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, secondProductCreateResponse.StatusCode);
        var secondProduct = await secondProductCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(secondProduct);
        TrackCreatedProductId(secondProduct!.Id);

        var dishCreateResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "Картофельное блюдо",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = firstProduct!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, dishCreateResponse.StatusCode);
        var dish = await dishCreateResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(dish);
        TrackCreatedDishId(dish!.Id);

        var request = new Dish
        {
            Name = "Картофель с сыром",
            Photos = new List<string> { "https://cdn.test/kartofel-s-syrom.png" },
            Calories = 0,
            Proteins = 0,
            Fats = 0,
            Carbs = 0,
            PortionSize = 150,
            Category = DishCategory.Второе,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = secondProduct!.Id, Quantity = 150 }
            ]
        };

        var response = await _client.PutAsJsonAsync($"/api/dishes/{dish!.Id}", request);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.True(string.IsNullOrWhiteSpace(await response.Content.ReadAsStringAsync()));

        var updatedResponse = await _client.GetAsync($"/api/dishes/{dish.Id}");
        var body = await updatedResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(body);
        TrackCreatedDishId(body!.Id);
        Assert.Equal(request.Name, body!.Name);
        Assert.Equal(request.Calories, body.Calories, 2);
        Assert.Equal(request.Proteins, body.Proteins, 2);
        Assert.Equal(request.Fats, body.Fats, 2);
        Assert.Equal(request.Carbs, body.Carbs, 2);
        Assert.Equal(request.PortionSize, body.PortionSize, 2);
        Assert.Equal(DishCategory.Второе, body.Category);
        Assert.Equal(DishFlags.None, body.Flags);
        Assert.Equal(secondProduct.Id, body.Composition[0].ProductId);
        Assert.Equal(150, body.Composition[0].Quantity, 2);
    }

    // Проверяет, что удаление продукта, который используется в блюде, возвращает 400
    [Fact]
    public async Task Delete_Product_WhenUsedInDish_ReturnsBadRequestBody()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Говядина",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var dishCreateResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "Говяжий суп",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, dishCreateResponse.StatusCode);
        var dish = await dishCreateResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(dish);
        TrackCreatedDishId(dish!.Id);

        var response = await _client.DeleteAsync($"/api/products/{product.Id}");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // Проверяет, что удаление блюда возвращает 204 и после этого блюдо исчезает.
    [Fact]
    public async Task Delete_Dish_ReturnsNoContentAndRemovesBody()
    {
        var productCreateResponse = await _client.PostAsJsonAsync("/api/products", new Product
        {
            Name = "Огурец",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            Category = ProductCategory.Овощи,
            Cooking = CookingRequirement.Готовый_к_употреблению,
            Flags = ProductFlags.None
        });
        Assert.Equal(HttpStatusCode.Created, productCreateResponse.StatusCode);
        var product = await productCreateResponse.Content.ReadFromJsonAsync<Product>(JsonOptions);
        Assert.NotNull(product);
        TrackCreatedProductId(product!.Id);

        var dishCreateResponse = await _client.PostAsJsonAsync("/api/dishes", new Dish
        {
            Name = "Миска с огурцом",
            Photos = new List<string>(),
            Calories = 100,
            Proteins = 10,
            Fats = 5,
            Carbs = 20,
            PortionSize = 100,
            Category = DishCategory.Салат,
            Flags = DishFlags.None,
            Composition =
            [
                new DishProduct { ProductId = product!.Id, Quantity = 100 }
            ]
        });
        Assert.Equal(HttpStatusCode.Created, dishCreateResponse.StatusCode);
        var dish = await dishCreateResponse.Content.ReadFromJsonAsync<Dish>(JsonOptions);
        Assert.NotNull(dish);
        TrackCreatedDishId(dish!.Id);

        var response = await _client.DeleteAsync($"/api/dishes/{dish!.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.True(string.IsNullOrWhiteSpace(await response.Content.ReadAsStringAsync()));

        var deletedResponse = await _client.GetAsync($"/api/dishes/{dish.Id}");
        Assert.Equal(HttpStatusCode.NotFound, deletedResponse.StatusCode);
    }
}




