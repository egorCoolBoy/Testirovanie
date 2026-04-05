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

        public DishesController(AppDbContext db) => _db = db;

        [HttpGet]
        public async Task<IEnumerable<Dish>> Get()
        {
            return await _db.Dishes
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
            // Подтягиваем продукты из БД по ID
            foreach (var dp in dish.Composition)
            {
                dp.Product = await _db.Products.FindAsync(dp.ProductId);
                if (dp.Product == null)
                    return BadRequest($"Продукт с ID {dp.ProductId} не найден");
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

            // Обновляем состав
            dish.Composition.Clear();
            foreach (var dp in updated.Composition)
            {
                var product = await _db.Products.FindAsync(dp.ProductId);
                if (product == null)
                    return BadRequest($"Продукт с ID {dp.ProductId} не найден");

                dish.Composition.Add(new DishProduct
                {
                    ProductId = dp.ProductId,
                    Product = product,
                    Quantity = dp.Quantity
                });
            }

            dish.UpdatedAt = DateTime.UtcNow;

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
    }
}