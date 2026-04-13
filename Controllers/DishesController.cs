using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testing.Data;
using Testing.Models;
using Testing.Services;

namespace Testing.Controllers
{
    [ApiController]
    [Route("api/dishes")]
    public class DishesController : ControllerBase
    {
        private readonly AppDbContext _db;
        private readonly DishService _dishService;

        public DishesController(AppDbContext db, DishService dishService)
        {
            _db = db;
            _dishService = dishService;
        }

        [HttpGet]
        public async Task<IEnumerable<Dish>> Get(
            [FromQuery] DishCategory? category,
            [FromQuery] DishFlags? flags,
            [FromQuery] string? search)
        {
            var query = _db.Dishes.AsQueryable();

            if (category.HasValue)
                query = query.Where(d => d.Category == category.Value);

            if (flags.HasValue)
                query = query.Where(d => (d.Flags & flags.Value) == flags.Value);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var pattern = $"%{search.Trim()}%";
                query = query.Where(d => EF.Functions.ILike(d.Name, pattern));
            }

            return await query
                .Include(d => d.Composition)
                .ThenInclude(dp => dp.Product)
                .ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Dish>> Get(int id)
        {
            var dish = await _db.Dishes
                .Include(d => d.Composition)
                .ThenInclude(dp => dp.Product)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (dish == null) return NotFound();
            return dish;
        }

        [HttpPost]
        public async Task<ActionResult<Dish>> Create(Dish dish)
        {
            var ingredients = dish.Composition
                .Select(dp => new ProductIngredient { ProductId = dp.ProductId, Quantity = dp.Quantity })
                .ToList();

            var productIds = ingredients
                .Select(i => i.ProductId)
                .Distinct()
                .ToList();

            var products = await _db.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);

            // Подтягиваем продукты из БД по ID
            foreach (var dp in dish.Composition)
            {
                if (!products.TryGetValue(dp.ProductId, out var product))
                    return BadRequest($"Продукт с ID {dp.ProductId} не найден");

                dp.Product = product;
            }

            var calculatedNutrition = DishService.AutoCalculateNutrition(ingredients, dish.PortionSize, products);
            if (!HasManualNutrition(dish))
            {
                ApplyNutrition(dish, calculatedNutrition);
            }

            _db.Dishes.Add(dish);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = dish.Id }, dish);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, Dish updated)
        {
            var dish = await _db.Dishes
                .Include(d => d.Composition)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (dish == null) return NotFound();

            // Обновляем основные поля
            dish.Name = updated.Name;
            dish.Photos = updated.Photos;
            dish.PortionSize = updated.PortionSize;
            dish.Category = updated.Category;
            dish.Flags = updated.Flags;

            // КБЖУ
            dish.Calories = updated.Calories;
            dish.Proteins = updated.Proteins;
            dish.Fats = updated.Fats;
            dish.Carbs = updated.Carbs;

            var ingredients = updated.Composition
                .Select(dp => new ProductIngredient { ProductId = dp.ProductId, Quantity = dp.Quantity })
                .ToList();

            var productIds = ingredients
                .Select(i => i.ProductId)
                .Distinct()
                .ToList();

            var products = await _db.Products
                .Where(p => productIds.Contains(p.Id))
                .ToDictionaryAsync(p => p.Id);

            // Обновляем состав
            dish.Composition.Clear();
            foreach (var dp in updated.Composition)
            {
                if (!products.TryGetValue(dp.ProductId, out var product))
                    return BadRequest($"Продукт с ID {dp.ProductId} не найден");

                dish.Composition.Add(new DishProduct
                {
                    ProductId = dp.ProductId,
                    Product = product,
                    Quantity = dp.Quantity
                });
            }

            var calculatedNutrition = DishService.AutoCalculateNutrition(ingredients, updated.PortionSize, products);
            if (!HasManualNutrition(updated))
            {
                ApplyNutrition(dish, calculatedNutrition);
            }

            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var dish = await _db.Dishes.FindAsync(id);
            if (dish == null) return NotFound();

            _db.Dishes.Remove(dish);
            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpPost("calculate-nutrition")]
        public async Task<ActionResult<NutritionInfo>> CalculateNutrition(NutritionCalculationRequest request)
        {
            try
            {
                var nutrition = await _dishService.CalculateNutritionAsync(request);
                return Ok(nutrition);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
        }

        private static bool HasManualNutrition(Dish dish)
        {
            return dish.Calories != 0 || dish.Proteins != 0 || dish.Fats != 0 || dish.Carbs != 0;
        }

        private static void ApplyNutrition(Dish dish, NutritionInfo nutrition)
        {
            dish.Calories = nutrition.Calories;
            dish.Proteins = nutrition.Proteins;
            dish.Fats = nutrition.Fats;
            dish.Carbs = nutrition.Carbs;
        }
    }
}