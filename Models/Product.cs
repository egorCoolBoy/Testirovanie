using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Testing.Models
{
    public enum ProductCategory
    {
        Замороженный, Мясной, Овощи, Зелень, Специи, Крупы, Консервы, Жидкость, Сладости
    }

    public enum CookingRequirement
    {
        Готовый_к_употреблению, Полуфабрикат, Требует_приготовления
    }

    [Flags]
    public enum ProductFlags
    {
        None = 0,
        Веган = 1,
        Без_глютена = 2,
        Без_сахара = 4
    }

    public class Product : IValidatableObject
    {
        public int Id { get; set; }

        [Required, MinLength(2)]
        public string Name { get; set; } = string.Empty;
        public List<string> Photos { get; set; } = new();

        [Required, Range(0.0, 1000.0)]
        public double Calories { get; set; }

        [Required, Range(0.0, 100.0)]
        public double Proteins { get; set; }

        [Required, Range(0.0, 100.0)]
        public double Fats { get; set; }

        [Required, Range(0.0, 100.0)]
        public double Carbs { get; set; }

        public string? Composition { get; set; }

        [Required]
        public ProductCategory Category { get; set; }

        [Required]
        public CookingRequirement Cooking { get; set; }

        [JsonConverter(typeof(ProductFlagsJsonConverter))]
        public ProductFlags Flags { get; set; } = ProductFlags.None;

    
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        // Проверка суммы БЖУ
        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            // Допускаем полностью нулевые КБЖУ (например, вода).
            if (Calories == 0 && Proteins == 0 && Fats == 0 && Carbs == 0)
            {
                yield break;
            }

            double sum = Proteins + Fats + Carbs;
            if (sum > 100)
            {
                yield return new ValidationResult(
                    $"Сумма БЖУ на 100 г не может превышать 100 (текущая сумма: {sum})",
                    new[] { nameof(Proteins), nameof(Fats), nameof(Carbs) }
                );
            }
        }
    }
}