using Testing.Models;

namespace Testing.Services
{
    public class DishService
    {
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