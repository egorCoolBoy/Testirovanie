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

        public override int SaveChanges()
        {
            ApplyTimestamps();
            return base.SaveChanges();
        }

        public override int SaveChanges(bool acceptAllChangesOnSuccess)
        {
            ApplyTimestamps();
            return base.SaveChanges(acceptAllChangesOnSuccess);
        }

        public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            ApplyTimestamps();
            return base.SaveChangesAsync(cancellationToken);
        }

        public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
        {
            ApplyTimestamps();
            return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        }

        private void ApplyTimestamps()
        {
            var now = DateTime.UtcNow;

            foreach (var entry in ChangeTracker.Entries<Product>())
            {
                if (entry.State == EntityState.Added)
                {
                    entry.Entity.CreatedAt = now;
                    entry.Entity.UpdatedAt = null;
                }
                else if (entry.State == EntityState.Modified)
                {
                    // CreatedAt фиксируется при создании и не должен обновляться.
                    entry.Property(p => p.CreatedAt).IsModified = false;
                    entry.Entity.UpdatedAt = now;
                }
            }

            foreach (var entry in ChangeTracker.Entries<Dish>())
            {
                if (entry.State == EntityState.Added)
                {
                    entry.Entity.CreatedAt = now;
                    entry.Entity.UpdatedAt = null;
                }
                else if (entry.State == EntityState.Modified)
                {
                    // CreatedAt фиксируется при создании и не должен обновляться.
                    entry.Property(d => d.CreatedAt).IsModified = false;
                    entry.Entity.UpdatedAt = now;
                }
            }
        }
    }
}