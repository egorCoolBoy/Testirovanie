using Microsoft.EntityFrameworkCore;
using Testing.Models;

namespace Testing.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options) { }

        public DbSet<Product> Products { get; set; }
        public DbSet<Dish> Dishes { get; set; }
        public DbSet<DishProduct> DishProducts { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            // Конфигурация связи "многие-ко-многим" Dish <-> Product через DishProduct
            modelBuilder.Entity<DishProduct>()
                .HasOne(dp => dp.Product)
                .WithMany()
                .OnDelete(DeleteBehavior.Restrict); // запрет каскадного удаления продуктов

            modelBuilder.Entity<Dish>()
                .HasMany(d => d.Composition)
                .WithOne()
                .OnDelete(DeleteBehavior.Cascade); // удаление блюда удаляет связь

            // Ограничения для диапазонов БЖУ и Фото можно оставить в модели через DataAnnotations
        }
    }
}