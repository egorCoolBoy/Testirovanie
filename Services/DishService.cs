using Microsoft.EntityFrameworkCore;
using Testing.Data;
using Testing.Models;

namespace Testing.Services
{
    public class DishService
    {
        private readonly AppDbContext _db;

        public DishService(AppDbContext db)
        {
            _db = db;
        }

        public async Task<NutritionInfo> CalculateNutritionAsync(NutritionCalculationRequest request)
        {
            ArgumentNullException.ThrowIfNull(request);

            var ingredients = request.Ingredients ?? new List<ProductIngredient>();

            var productIds = ingredients
                .Select(i => i.ProductId)
                .Distinct()
                .ToList();

            var products = await _db.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);

            return AutoCalculateNutrition(ingredients, request.PortionSize, products);
        }

        public static NutritionInfo AutoCalculateNutrition(
            IEnumerable<ProductIngredient> ingredients,
            double portionSize,
            IReadOnlyDictionary<int, Product> products)
        {
            if (ingredients == null || !ingredients.Any())
                throw new ArgumentException("Состав не может быть пустым");

            if (portionSize <= 0)
                throw new ArgumentException("Размер порции должен быть больше нуля");

            if (products == null)
                throw new ArgumentException("Список продуктов не может быть null");

            double totalCalories = 0;
            double totalProteins = 0;
            double totalFats = 0;
            double totalCarbs = 0;

            foreach (var ingredient in ingredients)
            {
                if (ingredient.Quantity <= 0)
                    throw new ArgumentException("Количество каждого продукта должно быть больше нуля");

                if (!products.TryGetValue(ingredient.ProductId, out var product))
                    throw new ArgumentException($"Продукт с ID {ingredient.ProductId} не найден");

                var quantity = ingredient.Quantity;

                totalCalories += (product.Calories / 100) * quantity;
                totalProteins += (product.Proteins / 100) * quantity;
                totalFats += (product.Fats / 100) * quantity;
                totalCarbs += (product.Carbs / 100) * quantity;
            }

            return new NutritionInfo
            {
                Calories = Math.Round(totalCalories, 2),
                Proteins = Math.Round(totalProteins, 2),
                Fats = Math.Round(totalFats, 2),
                Carbs = Math.Round(totalCarbs, 2),
                PortionSize = portionSize
            };
        }

        public static void ApplyFlags(Dish dish)
        {
            bool isVegan = true, isGlutenFree = true, isSugarFree = true;

            foreach (var dp in dish.Composition)
            {
                isVegan &= dp.Product.Flags.HasFlag(ProductFlags.Веган);
                isGlutenFree &= dp.Product.Flags.HasFlag(ProductFlags.Без_глютена);
                isSugarFree &= dp.Product.Flags.HasFlag(ProductFlags.Без_сахара);
            }

            var allowedFlags = DishFlags.None;
            if (isVegan) allowedFlags |= DishFlags.Веган;
            if (isGlutenFree) allowedFlags |= DishFlags.Без_глютена;
            if (isSugarFree) allowedFlags |= DishFlags.Без_сахара;

            dish.Flags &= allowedFlags;
        }
    }
}