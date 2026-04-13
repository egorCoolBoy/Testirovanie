using System.Collections.Generic;

namespace Testing.Models
{
    public class ProductIngredient
    {
        public int ProductId { get; set; }
        public double Quantity { get; set; } // граммы
    }

    public class NutritionCalculationRequest
    {
        public List<ProductIngredient> Ingredients { get; set; } = new();
        public double PortionSize { get; set; } // граммы порции
    }
}
