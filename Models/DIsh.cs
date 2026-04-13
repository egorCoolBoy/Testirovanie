using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Testing.Models
{
    public enum DishCategory
    {
        Десерт, Первое, Второе, Напиток, Салат, Суп, Перекус
    }

    [Flags]
    public enum DishFlags
    {
        None = 0,
        Веган = 1,
        Без_глютена = 2,
        Без_сахара = 4
    }

    public class DishProduct
    {
        public int Id { get; set; }

        [Required]
        public int ProductId { get; set; }  // <-- теперь только ID продукта

        public Product? Product { get; set; } // навигационное свойство для EF

        [Required, Range(0.01, double.MaxValue)]
        public double Quantity { get; set; } // в граммах
    }

    public class Dish 
    {
        public int Id { get; set; }

        [Required, MinLength(2)]
        public string Name { get; set; }

        public List<string>?Photos { get; set; }

        [Required, Range(0, 10000)]
        public double Calories { get; set; }

        [Required, Range(0, 1000)]
        public double Proteins { get; set; }

        [Required, Range(0, 1000)]
        public double Fats { get; set; }

        [Required, Range(0, 1000)]
        public double Carbs { get; set; }

        [Required, MinLength(1)]
        public List<DishProduct> Composition { get; set; } = new();

        [Required, Range(0.01, double.MaxValue)]
        public double PortionSize { get; set; }

        [Required]
        public DishCategory Category { get; set; }

        public DishFlags Flags { get; set; } = DishFlags.None;


        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime? UpdatedAt { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            // Проверка на состав
            if (Composition == null || Composition.Count == 0)
                yield return new ValidationResult(
                    "Состав блюда не может быть пустым",
                    new[] { nameof(Composition) }
                );

            // Можно добавить проверку диапазонов КБЖУ
            if (Calories < 0)
                yield return new ValidationResult("Калории не могут быть отрицательными", new[] { nameof(Calories) });
            if (Proteins < 0)
                yield return new ValidationResult("Белки не могут быть отрицательными", new[] { nameof(Proteins) });
            if (Fats < 0)
                yield return new ValidationResult("Жиры не могут быть отрицательными", new[] { nameof(Fats) });
            if (Carbs < 0)
                yield return new ValidationResult("Углеводы не могут быть отрицательными", new[] { nameof(Carbs) });
        }
    }
}