using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Testing.Data;
using Testing.Models;
using System.ComponentModel.DataAnnotations;

namespace Testing.Controllers
{
    [ApiController]
    [Route("api/products")]
    public class ProductsController : ControllerBase
    {
        private readonly AppDbContext _db;
        public ProductsController(AppDbContext db) => _db = db;

        [HttpGet]
        public async Task<IEnumerable<Product>> Get(
            [FromQuery] ProductCategory? category,
            [FromQuery] CookingRequirement? cooking,
            [FromQuery] ProductFlags? flags,
            [FromQuery] string? search,
            [FromQuery] string? sort)
        {
            var query = _db.Products.AsQueryable();

            if (category.HasValue) query = query.Where(p => p.Category == category.Value);
            if (cooking.HasValue) query = query.Where(p => p.Cooking == cooking.Value);
            if (flags.HasValue) query = query.Where(p => (p.Flags & flags.Value) == flags.Value);
            if (!string.IsNullOrEmpty(search))
            {
                var searchLower = search.ToLower();
                query = query.Where(p => p.Name.ToLower().Contains(searchLower));
            }

            query = sort switch
            {
                "name" => query.OrderBy(p => p.Name),
                "calories" => query.OrderBy(p => p.Calories),
                "proteins" => query.OrderBy(p => p.Proteins),
                "fats" => query.OrderBy(p => p.Fats),
                "carbs" => query.OrderBy(p => p.Carbs),
                _ => query
            };

            return await query.ToListAsync();
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Product>> Get(int id)
        {
            var product = await _db.Products.FindAsync(id);
            if (product == null) return NotFound();
            return product;
        }

        [HttpPost]
        public async Task<ActionResult<Product>> Create(Product product)
        {
            // Валидация модели + суммы БЖУ
            var validationResults = new List<ValidationResult>();
            var context = new ValidationContext(product, null, null);
            bool isValid = Validator.TryValidateObject(product, context, validationResults, true);

            if (!isValid)
            {
                foreach (var vr in validationResults)
                    ModelState.AddModelError(string.Join(",", vr.MemberNames), vr.ErrorMessage ?? string.Empty);
                return BadRequest(ModelState);
            }

            _db.Products.Add(product);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(Get), new { id = product.Id }, product);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(int id, Product updated)
        {
            var product = await _db.Products.FindAsync(id);
            if (product == null) return NotFound();

            var linkedDishIds = await _db.DishProducts
                .Where(dp => dp.ProductId == id)
                .Select(dp => EF.Property<int?>(dp, "DishId"))
                .Where(dishId => dishId.HasValue)
                .Select(dishId => dishId!.Value)
                .Distinct()
                .ToListAsync();

            if (linkedDishIds.Count > 0)
            {
                var dishNames = await _db.Dishes
                    .Where(d => linkedDishIds.Contains(d.Id))
                    .Select(d => d.Name)
                    .ToListAsync();

                return BadRequest(new
                {
                    message = "Продукт используется в блюдах и не может быть отредактирован.",
                    dishNames
                });
            }

            product.Name = updated.Name;
            product.Photos = updated.Photos;
            product.Calories = updated.Calories;
            product.Proteins = updated.Proteins;
            product.Fats = updated.Fats;
            product.Carbs = updated.Carbs;
            product.Composition = updated.Composition;
            product.Category = updated.Category;
            product.Cooking = updated.Cooking;
            product.Flags = updated.Flags;

            // Валидация после обновления
            var validationResults = new List<ValidationResult>();
            var context = new ValidationContext(product, null, null);
            bool isValid = Validator.TryValidateObject(product, context, validationResults, true);

            if (!isValid)
            {
                foreach (var vr in validationResults)
                    ModelState.AddModelError(string.Join(",", vr.MemberNames), vr.ErrorMessage ?? string.Empty);
                return BadRequest(ModelState);
            }

            await _db.SaveChangesAsync();
            return NoContent();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var product = await _db.Products.FindAsync(id);
            if (product == null) return NotFound();

            var links = await _db.DishProducts
                .Where(dp => dp.ProductId == id)
                .Select(dp => new
                {
                    Link = dp,
                    DishId = EF.Property<int?>(dp, "DishId")
                })
                .ToListAsync();

            if (links.Any(link => link.DishId.HasValue))
            {
                var dishIds = links
                    .Where(link => link.DishId.HasValue)
                    .Select(link => link.DishId!.Value)
                    .Distinct()
                    .ToList();

                var dishNames = await _db.Dishes
                    .Where(d => dishIds.Contains(d.Id))
                    .Select(d => d.Name)
                    .ToListAsync();

                return BadRequest(new
                {
                    message = "Продукт используется в блюдах и не может быть удалён.",
                    dishNames
                });
            }

            var orphanLinks = links
                .Where(link => !link.DishId.HasValue)
                .Select(link => link.Link)
                .ToList();

            if (orphanLinks.Count > 0)
                _db.DishProducts.RemoveRange(orphanLinks);

            _db.Products.Remove(product);
            await _db.SaveChangesAsync();
            return NoContent();
        }
    }
}